using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class DiscussionRepository(DataContext context)
{
  private IQueryable<ForumThread> Threads(bool canModerate)
    => canModerate ? context.ForumThreads : context.ForumThreads.PublicThreads();

  public async Task<PagedList<ForumTopicDto>> GetTopicsAsync(string? board, int page, int pageSize, bool canModerate, CancellationToken ct)
  {
    var threads = Threads(canModerate);
    if (board != null) threads = threads.Where(thread => thread.Boards.Contains(board));
    var count = await threads.CountAsync(ct);
    var offset = ((long)page - 1) * pageSize;
    var topics = offset >= count ? [] : await threads
      .Select(thread => new
      {
        thread.Id,
        thread.Title,
        First = thread.Posts.Single(post => post.Number == 1),
        Last = thread.Posts.OrderByDescending(post => post.Number).First(),
        Count = thread.Posts.Count
      })
      .OrderByDescending(thread => thread.Last.CreatedAt).ThenByDescending(thread => thread.Id)
      .Skip((int)offset).Take(pageSize)
      .Select(thread => new ForumTopicDto(thread.Id, thread.Title, thread.First.IsHidden,
        thread.Count - 1, thread.First.Author!.UserName, thread.Last.Id,
        !thread.Last.IsHidden || canModerate ? thread.Last.Author!.UserName : null, thread.Last.CreatedAt))
      .ToListAsync(ct);
    return new PagedList<ForumTopicDto>(topics, count, page, pageSize);
  }

  public Task<ForumThreadDto?> GetThreadAsync(int threadId, bool canModerate, CancellationToken ct)
    => Threads(canModerate).Where(thread => thread.Id == threadId)
      .Select(thread => new ForumThreadDto(thread.Id, thread.Title, thread.Boards))
      .SingleOrDefaultAsync(ct);

  public async Task<DiscussionLocation?> FindAsync(DiscussionTarget target, DiscussionActor actor, CancellationToken ct, bool includeFollow = false)
  {
    if (target.IsTutorial)
      return await context.Tutorials.Where(tutorial => tutorial.Id == target.Id
        && (!tutorial.IsHidden || actor.CanModerate)
        && tutorial.Revisions.Any(revision => revision.RevisionMetadata.Status == Enums.RevisionStatus.Committed))
        .Select(tutorial => new DiscussionLocation(tutorial.Id, false, tutorial.IsHidden, false, true))
        .SingleOrDefaultAsync(ct);
    var followed = includeFollow && actor.Id.HasValue;
    if (!target.IsReview)
      return await Threads(actor.CanModerate).Where(thread => thread.Id == target.Id)
        .Select(thread => new DiscussionLocation(thread.Id, false,
          thread.Posts.Any(post => post.Number == 1 && post.IsHidden),
          followed && context.DiscussionFollows.Any(follow => follow.ForumThreadId == thread.Id && follow.UserId == actor.Id)))
        .SingleOrDefaultAsync(ct);

    return await context.GuitarReviews
      .Where(review => review.Id == target.Id
        && (!review.IsHidden || actor.CanModerate || actor.Id == review.UserId))
      .Select(review => new DiscussionLocation(review.Id, true, review.IsHidden,
        followed && context.DiscussionFollows.Any(follow => follow.GuitarReviewId == review.Id && follow.UserId == actor.Id)))
      .SingleOrDefaultAsync(ct);
  }

  public Task<int> SetFollowingAsync(DiscussionLocation location, int userId, bool following, CancellationToken ct)
  {
    if (!following)
      return context.DiscussionFollows.Where(item => item.UserId == userId &&
        (location.IsReview ? item.GuitarReviewId == location.Id : item.ForumThreadId == location.Id))
        .ExecuteDeleteAsync(ct);

    return location.IsReview
      ? context.Database.ExecuteSqlAsync($"""
        INSERT INTO discussion_follows (guitar_review_id, user_id) VALUES ({location.Id}, {userId}) ON CONFLICT DO NOTHING
        """, ct)
      : context.Database.ExecuteSqlAsync($"""
        INSERT INTO discussion_follows (forum_thread_id, user_id) VALUES ({location.Id}, {userId}) ON CONFLICT DO NOTHING
        """, ct);
  }

  private IQueryable<DiscussionPost> Posts(DiscussionLocation location) => location.IsTutorial
    ? context.TutorialComments.Where(post => post.TutorialId == location.Id)
    : location.IsReview ? context.ReviewComments.Where(post => post.ReviewId == location.Id)
      : context.ForumPosts.Where(post => post.ThreadId == location.Id);

  public async Task<DiscussionPageDto?> GetPostsAsync(DiscussionLocation location, int page, int? postId,
    int pageSize, DiscussionActor actor, CancellationToken ct)
  {
    var posts = Posts(location);
    if (postId.HasValue)
    {
      var number = await posts.Where(post => post.Id == postId).Select(post => (int?)post.Number).SingleOrDefaultAsync(ct);
      if (number == null) return null;
      page = await posts.CountAsync(post => post.Number < number, ct) / pageSize + 1;
    }

    var count = await posts.CountAsync(ct);
    var totalPages = (int)Math.Ceiling(count / (double)pageSize);
    page = Math.Min(page, Math.Max(1, totalPages));
    var offset = ((long)page - 1) * pageSize;
    var items = offset >= count ? [] : await posts.OrderBy(post => post.Number).Skip((int)offset).Take(pageSize)
      .Select(post => new DiscussionPostDto(post.Id, post.Number,
        !post.IsHidden || actor.CanModerate ? post.AuthorId : null,
        !post.IsHidden || actor.CanModerate ? post.Author!.UserName : null,
        !post.IsHidden || actor.CanModerate ? post.Body : null,
        post.CreatedAt, !post.IsHidden || actor.CanModerate ? post.EditedAt : null, post.IsHidden,
        !post.IsHidden || actor.CanModerate ? post.ReplyToId : null,
        !post.IsHidden || actor.CanModerate
          ? posts.Where(parent => parent.Id == post.ReplyToId).Select(parent => (int?)parent.Number).FirstOrDefault()
          : null))
      .ToListAsync(ct);
    if (!location.IsTutorial) await AddMentionLinksAsync(items, ct);
    return new DiscussionPageDto(items, page, totalPages, count,
      actor.Id.HasValue && !location.IsHidden, actor.Id.HasValue && actor.CanModerate, location.IsFollowing);
  }

  private async Task AddMentionLinksAsync(List<DiscussionPostDto> posts, CancellationToken ct)
  {
    var postsWithMentions = posts.Select(post => (Post: post, Mentions: DiscussionMentions.Find(post.Body).ToArray()))
      .Where(item => item.Mentions.Length != 0).ToArray();
    if (postsWithMentions.Length == 0) return;

    var names = postsWithMentions.SelectMany(item => item.Mentions).Select(mention => mention.NormalizedName)
      .Distinct(StringComparer.Ordinal).ToArray();
    var users = await context.Users
      .Where(user => names.Contains(user.NormalizedUserName!) && user.UserName != null)
      .Select(user => new { Name = user.NormalizedUserName!, Username = user.UserName! })
      .ToDictionaryAsync(user => user.Name, user => user.Username, StringComparer.Ordinal, ct);

    foreach (var (post, mentions) in postsWithMentions)
      post.Mentions = mentions.Where(mention => users.ContainsKey(mention.NormalizedName))
        .Select(mention => new DiscussionMentionDto(mention.Start, mention.Length, users[mention.NormalizedName])).ToArray();
  }

  public async Task<ForumThread> AddThreadAsync(ForumThread thread, CancellationToken ct)
  {
    context.ForumThreads.Add(thread);
    await context.SaveChangesAsync(ct);
    return thread;
  }

  public async Task<DiscussionPost> AddPostAsync(DiscussionLocation location, int authorId, string body, int? replyToId, CancellationToken ct)
  {
    var number = (await Posts(location).MaxAsync(post => (int?)post.Number, ct) ?? 0) + 1;
    DiscussionPost post;
    if (location.IsTutorial)
    {
      var comment = new TutorialComment { TutorialId = location.Id, AuthorId = authorId, Body = body, Number = number, ReplyToId = replyToId };
      context.TutorialComments.Add(comment);
      post = comment;
    }
    else if (location.IsReview)
    {
      var comment = new ReviewComment { ReviewId = location.Id, AuthorId = authorId, Body = body, Number = number, ReplyToId = replyToId };
      context.ReviewComments.Add(comment);
      post = comment;
    }
    else
    {
      var reply = new ForumPost { ThreadId = location.Id, AuthorId = authorId, Body = body, Number = number, ReplyToId = replyToId };
      context.ForumPosts.Add(reply);
      post = reply;
    }
    await context.SaveChangesAsync(ct);
    return post;
  }

  public Task<DiscussionPost?> FindPostAsync(DiscussionLocation location, int postId, CancellationToken ct)
    => Posts(location).SingleOrDefaultAsync(post => post.Id == postId, ct);

  public Task<ReplyTarget?> FindReplyTargetAsync(DiscussionLocation location, int postId, CancellationToken ct)
    => Posts(location).Where(post => post.Id == postId && !post.IsHidden)
      .Select(post => new ReplyTarget(post.AuthorId)).SingleOrDefaultAsync(ct);

  public void DeletePost(DiscussionPost post)
  {
    if (post is ForumPost { Number: 1 } starter)
      context.ForumThreads.Remove(new ForumThread { Id = starter.ThreadId });
    else
      context.Remove(post);
  }
}

public record DiscussionLocation(int Id, bool IsReview, bool IsHidden, bool IsFollowing, bool IsTutorial = false);
public record ReplyTarget(int? AuthorId);
