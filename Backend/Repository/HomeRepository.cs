using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class HomeRepository(DataContext context, IEnumerable<IRevisionIdentitySource> identitySources)
{
  public const int RecentChangesLimit = 10;
  public const int RecentReviewsLimit = 5;
  public const int RecentDiscussionsLimit = 5;

  public async Task<HomeDto> GetHomeAsync(bool canModerate, CancellationToken cancellationToken)
  {
    var recentChanges = await GetRecentChangesAsync(cancellationToken);
    var recentReviews = await GetRecentReviewsAsync(canModerate, cancellationToken);
    var recentDiscussions = await GetRecentDiscussionsAsync(canModerate, cancellationToken);
    return new HomeDto(recentChanges, recentReviews, recentDiscussions);
  }

  private Task<List<HomeChangeDto>> GetRecentChangesAsync(CancellationToken cancellationToken)
  {
    var identities = identitySources
      .Select(source => source.Identities)
      .Aggregate((left, right) => left.Concat(right));

    return (from revision in context.RevisionMetadatas.AsNoTracking()
            where revision.Status == RevisionStatus.Committed
            join identity in identities on revision.Id equals identity.RevisionId into matches
            from identity in matches.DefaultIfEmpty()
            orderby revision.UpdatedAt ?? revision.CreatedAt descending, revision.Id descending
            select new HomeChangeDto(
              revision.Id,
              revision.ParentRevisionId,
              identity.EntityType ?? "Unknown",
              identity.EntityId,
              identity.EntityName ?? "Unknown",
              revision.Version,
              revision.CreatedBy == null ? null : revision.CreatedBy.UserName,
              revision.UpdatedAt ?? revision.CreatedAt))
      .Take(RecentChangesLimit)
      .ToListAsync(cancellationToken);
  }

  private Task<List<HomeReviewDto>> GetRecentReviewsAsync(bool canModerate, CancellationToken cancellationToken)
    => context.GuitarReviews
      .AsNoTracking()
      .VisibleReviews(canModerate)
      .OrderByDescending(review => review.UpdatedAt)
      .ThenByDescending(review => review.UserId)
      .Take(RecentReviewsLimit)
      .Join(
        context.Guitars.AsNoTracking(),
        review => review.GuitarId,
        guitar => guitar.Id,
        (review, guitar) => new HomeReviewDto(
          review.GuitarId,
          guitar.Name,
          guitar.Brand != null
            ? guitar.Brand.Name
            : guitar.Luthier != null
              ? guitar.Luthier.Name
              : null,
          review.UserId,
          review.User.UserName,
          review.Review.Substring(0, GuitarReviewExcerptDto.ExcerptLength),
          review.Review.Length > GuitarReviewExcerptDto.ExcerptLength,
          review.UpdatedAt,
          canModerate ? review.IsHidden : null))
      .ToListAsync(cancellationToken);

  private Task<List<HomeDiscussionDto>> GetRecentDiscussionsAsync(bool canModerate, CancellationToken cancellationToken)
  {
    var threads = (canModerate ? context.ForumThreads : context.ForumThreads.PublicThreads()).AsNoTracking();
    return threads
      .Select(thread => new
      {
        thread.Id,
        thread.Title,
        thread.Boards,
        First = thread.Posts.Single(post => post.Number == 1),
        Last = thread.Posts.OrderByDescending(post => post.Number).First(),
        Count = thread.Posts.Count
      })
      .OrderByDescending(thread => thread.Last.CreatedAt)
      .ThenByDescending(thread => thread.Id)
      .Take(RecentDiscussionsLimit)
      .Select(thread => new HomeDiscussionDto(
        thread.Id,
        thread.Title,
        thread.Boards,
        thread.First.IsHidden,
        thread.Count - 1,
        thread.Last.Id,
        !thread.Last.IsHidden || canModerate ? thread.Last.Author!.UserName : null,
        thread.Last.CreatedAt))
      .ToListAsync(cancellationToken);
  }
}
