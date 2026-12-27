using System.Linq.Expressions;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class SoundProfileRepository(DataContext context) : ISoundProfileRepository
{
  private static readonly Expression<Func<Guitar, SoundProfileTraitDto[]>> summaryProjection = BuildSummaryProjection();

  private static Expression<Func<Guitar, SoundProfileTraitDto[]>> BuildSummaryProjection()
  {
    var guitar = Expression.Parameter(typeof(Guitar), "guitar");
    var constructor = typeof(SoundProfileTraitDto).GetConstructor([typeof(int), typeof(double?), typeof(double?)])!;
    var summaries = SoundProfileQuery.Properties.Keys.Select(trait => Expression.New(constructor,
      SoundProfileQuery.Bind(SoundProfileQuery.AnswerCount(trait), guitar),
      SoundProfileQuery.Bind(SoundProfileQuery.Average(trait), guitar),
      SoundProfileQuery.Bind(SoundProfileQuery.Median(trait), guitar)));
    return Expression.Lambda<Func<Guitar, SoundProfileTraitDto[]>>(Expression.NewArrayInit(typeof(SoundProfileTraitDto), summaries), guitar);
  }

  public Task<bool> GuitarExistsAsync(int guitarId, CancellationToken cancellationToken)
    => context.Guitars.AnyAsync(g => g.Id == guitarId, cancellationToken);

  public async Task<Dictionary<string, SoundProfileTraitDto>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken)
  {
    var summaries = await context.Guitars.EligibleForSoundProfiles().Where(guitar => guitar.Id == guitarId)
      .Select(summaryProjection).SingleAsync(cancellationToken);
    return SoundProfileQuery.Properties.Keys.Select((trait, index) => (trait, summary: summaries[index]))
      .ToDictionary(item => item.trait, item => item.summary);
  }

  public Task<PagedList<SoundProfileVoteDto>> GetAllAsync(int guitarId, SoundProfileParams parameters, bool moderator = false)
  {
    return PagedList<SoundProfileVoteDto>.CreateAsync(
      Project(guitarId, moderator).OrderByDescending(v => v.UpdatedAt).ThenByDescending(v => v.UserId), parameters.Page, parameters.PageSize);
  }

  public Task<PagedList<GuitarReviewExcerptDto>> GetReviewExcerptsAsync(int guitarId, SoundProfileParams parameters, bool moderator)
    => PagedList<GuitarReviewExcerptDto>.CreateAsync(context.GuitarReviews.VisibleReviews(moderator)
      .Where(v => v.GuitarId == guitarId)
      .OrderByDescending(v => v.UpdatedAt).ThenByDescending(v => v.UserId)
      .Select(v => new GuitarReviewExcerptDto
      {
        UserId = v.UserId,
        Username = v.User.UserName,
        UpdatedAt = v.UpdatedAt,
        Excerpt = v.Review.Substring(0, GuitarReviewExcerptDto.ExcerptLength),
        HasMore = v.Review.Length > GuitarReviewExcerptDto.ExcerptLength,
        IsHidden = moderator ? v.IsHidden : null
      }), parameters.Page, parameters.PageSize);

  public Task<GuitarReviewDto?> GetReviewAsync(int guitarId, int userId, bool includeHidden, CancellationToken cancellationToken)
    => (from review in context.GuitarReviews
        where review.GuitarId == guitarId && review.UserId == userId && (includeHidden || !review.IsHidden)
        join vote in context.SoundProfileVotes.EligibleForSoundProfiles() on new { review.GuitarId, review.UserId } equals new { vote.GuitarId, vote.UserId } into ratings
        from vote in ratings.DefaultIfEmpty()
        select new GuitarReviewDto
        {
          Id = review.Id,
          UserId = review.UserId,
          Username = review.User.UserName,
          UpdatedAt = review.UpdatedAt,
          Review = review.Review,
          IsHidden = includeHidden ? review.IsHidden : null,
          RowVersion = includeHidden ? review.RowVersion : null,
          SoundProfile = vote == null ? null : new SoundProfileInput
          {
            Tone = vote.Tone,
            Sustain = vote.Sustain,
            Attack = vote.Attack,
            NoteSeparation = vote.NoteSeparation,
            Overtones = vote.Overtones,
            Fullness = vote.Fullness,
            DynamicRange = vote.DynamicRange,
            AcousticVolume = vote.AcousticVolume
          }
        }).SingleOrDefaultAsync(cancellationToken);

  public async Task<MyGuitarReviewDto> GetMyReviewAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => await context.GuitarReviews.Where(v => v.GuitarId == guitarId && v.UserId == userId)
      .Select(v => new MyGuitarReviewDto(v.Review, v.IsHidden)).SingleOrDefaultAsync(cancellationToken)
      ?? new MyGuitarReviewDto(null, false);

  public Task<SoundProfileVoteDto?> GetMineAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => Project(guitarId, true).SingleOrDefaultAsync(v => v.UserId == userId, cancellationToken);

  private IQueryable<SoundProfileVoteDto> Project(int guitarId, bool includeHidden)
  {
    var votes = context.SoundProfileVotes.EligibleForSoundProfiles().Where(vote => vote.GuitarId == guitarId);
    var reviews = context.GuitarReviews.VisibleReviews(includeHidden).Where(review => review.GuitarId == guitarId
      && context.Guitars.EligibleForSoundProfiles().Any(guitar => guitar.Id == guitarId));
    var contributors = votes.Select(vote => vote.UserId).Union(reviews.Select(review => review.UserId));
    return from userId in contributors
           join user in context.Users on userId equals user.Id
           join vote in votes on userId equals vote.UserId into ratings
           from vote in ratings.DefaultIfEmpty()
           join review in reviews on userId equals review.UserId into texts
           from review in texts.DefaultIfEmpty()
           select new SoundProfileVoteDto
           {
             UserId = userId,
             Username = user.UserName,
             UpdatedAt = review == null || (vote != null && vote.UpdatedAt > review.UpdatedAt) ? vote!.UpdatedAt : review.UpdatedAt,
             Review = review == null ? null : review.Review,
             IsHidden = includeHidden ? review != null && review.IsHidden : null,
             RowVersion = includeHidden && review != null ? review.RowVersion : null,
             Tone = vote == null ? null : vote.Tone,
             Sustain = vote == null ? null : vote.Sustain,
             Attack = vote == null ? null : vote.Attack,
             NoteSeparation = vote == null ? null : vote.NoteSeparation,
             Overtones = vote == null ? null : vote.Overtones,
             Fullness = vote == null ? null : vote.Fullness,
             DynamicRange = vote == null ? null : vote.DynamicRange,
             AcousticVolume = vote == null ? null : vote.AcousticVolume
           };
  }

  public async Task SaveVoteAsync(int guitarId, int userId, SoundProfilePatchInput input, CancellationToken cancellationToken)
  {
    var existing = await context.SoundProfileVotes.AsNoTracking()
      .SingleOrDefaultAsync(vote => vote.GuitarId == guitarId && vote.UserId == userId, cancellationToken);
    var now = DateTime.UtcNow;
    var vote = new SoundProfileVote
    {
      GuitarId = guitarId,
      UserId = userId,
      UpdatedAt = now,
      Tone = input.HasTrait(nameof(input.Tone)) ? input.Tone : existing?.Tone,
      Sustain = input.HasTrait(nameof(input.Sustain)) ? input.Sustain : existing?.Sustain,
      Attack = input.HasTrait(nameof(input.Attack)) ? input.Attack : existing?.Attack,
      NoteSeparation = input.HasTrait(nameof(input.NoteSeparation)) ? input.NoteSeparation : existing?.NoteSeparation,
      Overtones = input.HasTrait(nameof(input.Overtones)) ? input.Overtones : existing?.Overtones,
      Fullness = input.HasTrait(nameof(input.Fullness)) ? input.Fullness : existing?.Fullness,
      DynamicRange = input.HasTrait(nameof(input.DynamicRange)) ? input.DynamicRange : existing?.DynamicRange,
      AcousticVolume = input.HasTrait(nameof(input.AcousticVolume)) ? input.AcousticVolume : existing?.AcousticVolume
    };
    short?[] ratings = [vote.Tone, vote.Sustain, vote.Attack, vote.NoteSeparation, vote.Overtones, vote.Fullness,
      vote.DynamicRange, vote.AcousticVolume];
    if (ratings.All(value => value is null))
    {
      await RemoveVoteAsync(guitarId, userId, cancellationToken);
      return;
    }
    await EntityUpsert.SaveAsync(context, vote, () => context.SoundProfileVotes
      .Where(stored => stored.GuitarId == guitarId && stored.UserId == userId)
      .ExecuteUpdateAsync(setters => setters.SetProperty(stored => stored.UpdatedAt, now)
        .SetProperty(stored => stored.Tone, vote.Tone).SetProperty(stored => stored.Sustain, vote.Sustain)
        .SetProperty(stored => stored.Attack, vote.Attack).SetProperty(stored => stored.NoteSeparation, vote.NoteSeparation)
        .SetProperty(stored => stored.Overtones, vote.Overtones).SetProperty(stored => stored.Fullness, vote.Fullness)
        .SetProperty(stored => stored.DynamicRange, vote.DynamicRange).SetProperty(stored => stored.AcousticVolume, vote.AcousticVolume),
        cancellationToken), "ix_sound_profile_votes_guitar_id_user_id", cancellationToken);
  }

  public async Task SaveReviewAsync(int guitarId, int userId, string review, CancellationToken cancellationToken)
  {
    var now = DateTime.UtcNow;
    await EntityUpsert.SaveAsync(context,
      new GuitarReview { GuitarId = guitarId, UserId = userId, UpdatedAt = now, Review = review, IsHidden = false },
      () => context.GuitarReviews.Where(item => item.GuitarId == guitarId && item.UserId == userId)
        .ExecuteUpdateAsync(setters => setters.SetProperty(item => item.UpdatedAt, now)
          .SetProperty(item => item.Review, review), cancellationToken),
      "ix_guitar_reviews_guitar_id_user_id", cancellationToken);
  }

  public async Task<bool> RemoveVoteAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => await context.SoundProfileVotes.Where(vote => vote.GuitarId == guitarId && vote.UserId == userId)
      .ExecuteDeleteAsync(cancellationToken) > 0;

  public async Task<bool> RemoveReviewAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => await context.GuitarReviews.Where(review => review.GuitarId == guitarId && review.UserId == userId)
      .ExecuteDeleteAsync(cancellationToken) > 0;

  public async Task<bool> DeleteAsync(int guitarId, int userId, CancellationToken cancellationToken)
  {
    var review = await RemoveReviewAsync(guitarId, userId, cancellationToken);
    var vote = await RemoveVoteAsync(guitarId, userId, cancellationToken);
    return review || vote;
  }
}
