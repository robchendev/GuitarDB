using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class UserProfileRepository(DataContext context)
{
  private IQueryable<GuitarReview> PublicReviews => context.GuitarReviews.VisibleReviews(false);
  private IQueryable<ForumPost> PublicPosts => context.ForumPosts
    .Where(post => !post.IsHidden && context.ForumThreads.PublicThreads().Any(thread => thread.Id == post.ThreadId));

  public Task<UserProfileDto?> GetProfileAsync(string username, CancellationToken ct)
  {
    var posts = PublicPosts;
    var reviews = PublicReviews;
    return context.Users.Where(user => user.NormalizedUserName == username.ToUpperInvariant())
      .Select(user => new UserProfileDto(user.Id, user.CreatedAt,
        context.RevisionMetadatas.Count(revision => revision.CreatedById == user.Id && revision.Status == RevisionStatus.Committed),
        context.SoundProfileVotes.EligibleForSoundProfiles().Count(vote => vote.UserId == user.Id),
        posts.Count(post => post.AuthorId == user.Id),
        reviews.Count(review => review.UserId == user.Id)))
      .SingleOrDefaultAsync(ct);
  }

  public Task<PagedList<UserVoteActivityDto>> GetVotesAsync(int userId, PaginationParams page, CancellationToken ct)
    => PagedList<UserVoteActivityDto>.CreateAsync(context.SoundProfileVotes.EligibleForSoundProfiles().Where(vote => vote.UserId == userId)
      .OrderByDescending(vote => vote.UpdatedAt).ThenByDescending(vote => vote.Id)
      .Select(vote => new UserVoteActivityDto(vote.GuitarId, vote.Guitar.Name, vote.UpdatedAt, new SoundProfileInput
      {
        Tone = vote.Tone,
        Sustain = vote.Sustain,
        Attack = vote.Attack,
        NoteSeparation = vote.NoteSeparation,
        Overtones = vote.Overtones,
        Fullness = vote.Fullness,
        DynamicRange = vote.DynamicRange,
        AcousticVolume = vote.AcousticVolume
      })), page.Page, page.PageSize, ct);

  public Task<PagedList<UserReviewActivityDto>> GetReviewsAsync(int userId, PaginationParams page, CancellationToken ct)
    => PagedList<UserReviewActivityDto>.CreateAsync(
      from review in PublicReviews
      where review.UserId == userId
      join guitar in context.Guitars on review.GuitarId equals guitar.Id
      orderby review.UpdatedAt descending, review.Id descending
      select new UserReviewActivityDto(guitar.Id, guitar.Name, review.UpdatedAt,
        review.Review.Substring(0, GuitarReviewExcerptDto.ExcerptLength),
        review.Review.Length > GuitarReviewExcerptDto.ExcerptLength), page.Page, page.PageSize, ct);

  public Task<PagedList<UserForumPostDto>> GetPostsAsync(int userId, PaginationParams page, CancellationToken ct)
    => PagedList<UserForumPostDto>.CreateAsync(PublicPosts.Where(post => post.AuthorId == userId)
      .OrderByDescending(post => post.CreatedAt).ThenByDescending(post => post.Id)
      .Select(post => new UserForumPostDto(post.Id, post.ThreadId, post.Thread.Title, post.Number, post.CreatedAt)),
      page.Page, page.PageSize, ct);

  public Task<UserSoundProfilePreferenceDto?> GetPreferenceAsync(int userId, bool publicOnly, CancellationToken ct)
    => context.UserSoundProfilePreferences.Where(preference => preference.UserId == userId && (!publicOnly || !preference.IsPrivate))
      .Select(preference => new UserSoundProfilePreferenceDto(new SoundProfileInput
      {
        Tone = preference.Tone,
        Sustain = preference.Sustain,
        Attack = preference.Attack,
        NoteSeparation = preference.NoteSeparation,
        Overtones = preference.Overtones,
        Fullness = preference.Fullness,
        DynamicRange = preference.DynamicRange,
        AcousticVolume = preference.AcousticVolume
      }, preference.IsPrivate)).SingleOrDefaultAsync(ct);

  public async Task<int> SavePreferenceAsync(int userId, UserSoundProfilePreferenceDto input, CancellationToken ct)
  {
    if (!await context.Users.AnyAsync(user => user.Id == userId, ct)) return 0;
    return await EntityUpsert.SaveAsync(context, new UserSoundProfilePreference
    {
      UserId = userId,
      IsPrivate = input.IsPrivate,
      Tone = input.Traits.Tone,
      Sustain = input.Traits.Sustain,
      Attack = input.Traits.Attack,
      NoteSeparation = input.Traits.NoteSeparation,
      Overtones = input.Traits.Overtones,
      Fullness = input.Traits.Fullness,
      DynamicRange = input.Traits.DynamicRange,
      AcousticVolume = input.Traits.AcousticVolume
    }, () => context.UserSoundProfilePreferences.Where(preference => preference.UserId == userId)
      .ExecuteUpdateAsync(setters => setters.SetProperty(preference => preference.IsPrivate, input.IsPrivate)
        .SetProperty(preference => preference.Tone, input.Traits.Tone).SetProperty(preference => preference.Sustain, input.Traits.Sustain)
        .SetProperty(preference => preference.Attack, input.Traits.Attack).SetProperty(preference => preference.NoteSeparation, input.Traits.NoteSeparation)
        .SetProperty(preference => preference.Overtones, input.Traits.Overtones).SetProperty(preference => preference.Fullness, input.Traits.Fullness)
        .SetProperty(preference => preference.DynamicRange, input.Traits.DynamicRange).SetProperty(preference => preference.AcousticVolume, input.Traits.AcousticVolume),
        ct), "pk_user_sound_profile_preferences", ct);
  }

  public Task DeletePreferenceAsync(int userId, CancellationToken ct)
    => context.UserSoundProfilePreferences.Where(preference => preference.UserId == userId).ExecuteDeleteAsync(ct);
}
