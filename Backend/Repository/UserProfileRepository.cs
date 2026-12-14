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
  private IQueryable<SoundProfileVote> PublicVotes => context.SoundProfileVotes.Where(vote => !vote.User.ExcludeVotes);
  private IQueryable<GuitarReview> PublicReviews => context.GuitarReviews.VisibleReviews(false);
  private IQueryable<ForumPost> PublicPosts => context.ForumPosts
    .Where(post => !post.IsHidden && context.ForumThreads.PublicThreads().Any(thread => thread.Id == post.ThreadId));

  public Task<UserProfileDto?> GetProfileAsync(string username, CancellationToken ct)
  {
    var votes = PublicVotes;
    var posts = PublicPosts;
    var reviews = PublicReviews;
    return context.Users.Where(user => user.NormalizedUserName == username.ToUpperInvariant())
      .Select(user => new UserProfileDto(user.Id, user.CreatedAt,
        context.RevisionMetadatas.Count(revision => revision.CreatedById == user.Id && revision.Status == RevisionStatus.Committed),
        votes.Count(vote => vote.UserId == user.Id),
        posts.Count(post => post.AuthorId == user.Id),
        reviews.Count(review => review.UserId == user.Id)))
      .SingleOrDefaultAsync(ct);
  }

  public Task<PagedList<UserVoteActivityDto>> GetVotesAsync(int userId, PaginationParams page, CancellationToken ct)
    => PagedList<UserVoteActivityDto>.CreateAsync(PublicVotes.Where(vote => vote.UserId == userId)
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

  public Task<int> SavePreferenceAsync(int userId, UserSoundProfilePreferenceDto input, CancellationToken ct)
    => context.Database.ExecuteSqlAsync($"""
      INSERT INTO user_sound_profile_preferences
        (user_id, is_private, tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume)
      SELECT id, {input.IsPrivate}, {input.Traits.Tone}, {input.Traits.Sustain}, {input.Traits.Attack},
        {input.Traits.NoteSeparation}, {input.Traits.Overtones}, {input.Traits.Fullness},
        {input.Traits.DynamicRange}, {input.Traits.AcousticVolume}
      FROM "AspNetUsers" WHERE id = {userId}
      ON CONFLICT (user_id) DO UPDATE SET
        is_private = EXCLUDED.is_private, tone = EXCLUDED.tone, sustain = EXCLUDED.sustain, attack = EXCLUDED.attack,
        note_separation = EXCLUDED.note_separation, overtones = EXCLUDED.overtones, fullness = EXCLUDED.fullness,
        dynamic_range = EXCLUDED.dynamic_range, acoustic_volume = EXCLUDED.acoustic_volume
      """, ct);

  public Task DeletePreferenceAsync(int userId, CancellationToken ct)
    => context.UserSoundProfilePreferences.Where(preference => preference.UserId == userId).ExecuteDeleteAsync(ct);
}
