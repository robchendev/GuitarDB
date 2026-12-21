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
  private static readonly string[] traits =
    ["tone", "sustain", "attack", "noteSeparation", "overtones", "fullness", "dynamicRange", "acousticVolume"];

  public Task<bool> GuitarExistsAsync(int guitarId, CancellationToken cancellationToken)
    => context.Guitars.AnyAsync(g => g.Id == guitarId, cancellationToken);

  public async Task<Dictionary<string, SoundProfileTraitDto>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken)
  {
    // Each database-constrained 0..10 trait returns at most 11 frequency bins.
    var votes = context.SoundProfileVotes.Where(vote => vote.GuitarId == guitarId && !vote.User.ExcludeVotes);
    var frequencies = await Histogram(vote => vote.Tone, 0)
      .Concat(Histogram(vote => vote.Sustain, 1))
      .Concat(Histogram(vote => vote.Attack, 2))
      .Concat(Histogram(vote => vote.NoteSeparation, 3))
      .Concat(Histogram(vote => vote.Overtones, 4))
      .Concat(Histogram(vote => vote.Fullness, 5))
      .Concat(Histogram(vote => vote.DynamicRange, 6))
      .Concat(Histogram(vote => vote.AcousticVolume, 7))
      .ToListAsync(cancellationToken);
    return traits.Select((trait, index) =>
    {
      var bins = frequencies.Where(bin => bin.Trait == index).OrderBy(bin => bin.Value).ToArray();
      var count = bins.Sum(bin => bin.Count);
      if (count == 0) return (trait, Summary: new SoundProfileTraitDto(0, null, null));
      var lower = (count - 1) / 2;
      var upper = count / 2;
      var seen = 0;
      short lowerValue = 0, upperValue = 0;
      foreach (var bin in bins)
      {
        if (seen <= lower && seen + bin.Count > lower) lowerValue = bin.Value;
        if (seen <= upper && seen + bin.Count > upper) upperValue = bin.Value;
        seen += bin.Count;
      }
      return (trait, Summary: new SoundProfileTraitDto(count,
        bins.Sum(bin => (long)bin.Value * bin.Count) / (double)count, (lowerValue + upperValue) / 2.0));
    }).ToDictionary(item => item.trait, item => item.Summary);

    IQueryable<TraitFrequency> Histogram(Expression<Func<SoundProfileVote, short?>> value, int trait)
      => votes.Select(value).Where(answer => answer != null).GroupBy(answer => answer)
        .Select(group => new TraitFrequency { Trait = trait, Value = group.Key!.Value, Count = group.Count() });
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
        join vote in context.SoundProfileVotes on new { review.GuitarId, review.UserId } equals new { vote.GuitarId, vote.UserId } into ratings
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
    var votes = context.SoundProfileVotes.Where(vote => vote.GuitarId == guitarId);
    var reviews = context.GuitarReviews.VisibleReviews(includeHidden).Where(review => review.GuitarId == guitarId);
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

  public async Task SaveVoteAsync(int guitarId, int userId, SoundProfileInput input, CancellationToken cancellationToken)
  {
    var now = DateTime.UtcNow;
    await EntityUpsert.SaveAsync(context, new SoundProfileVote
    {
      GuitarId = guitarId,
      UserId = userId,
      UpdatedAt = now,
      Tone = input.Tone,
      Sustain = input.Sustain,
      Attack = input.Attack,
      NoteSeparation = input.NoteSeparation,
      Overtones = input.Overtones,
      Fullness = input.Fullness,
      DynamicRange = input.DynamicRange,
      AcousticVolume = input.AcousticVolume
    }, () => context.SoundProfileVotes.Where(vote => vote.GuitarId == guitarId && vote.UserId == userId)
      .ExecuteUpdateAsync(setters => setters.SetProperty(vote => vote.UpdatedAt, now)
        .SetProperty(vote => vote.Tone, input.Tone).SetProperty(vote => vote.Sustain, input.Sustain)
        .SetProperty(vote => vote.Attack, input.Attack).SetProperty(vote => vote.NoteSeparation, input.NoteSeparation)
        .SetProperty(vote => vote.Overtones, input.Overtones).SetProperty(vote => vote.Fullness, input.Fullness)
        .SetProperty(vote => vote.DynamicRange, input.DynamicRange).SetProperty(vote => vote.AcousticVolume, input.AcousticVolume),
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

  private sealed class TraitFrequency
  {
    public int Trait { get; set; }
    public short Value { get; set; }
    public int Count { get; set; }
  }
}
