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
    // Keep all eight ordered-set aggregates in one scan; PostgreSQL ignores NULL answers.
    var row = await context.Database.SqlQuery<AggregateRow>($"""
      SELECT
        ARRAY[count(tone)::int, count(sustain)::int, count(attack)::int, count(note_separation)::int,
          count(overtones)::int, count(fullness)::int, count(dynamic_range)::int, count(acoustic_volume)::int] AS counts,
        ARRAY[avg(tone)::float8, avg(sustain)::float8, avg(attack)::float8, avg(note_separation)::float8,
          avg(overtones)::float8, avg(fullness)::float8, avg(dynamic_range)::float8, avg(acoustic_volume)::float8] AS averages,
        ARRAY[percentile_cont(0.5) WITHIN GROUP (ORDER BY tone),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY sustain),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY attack),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY note_separation),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY overtones),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY fullness),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY dynamic_range),
          percentile_cont(0.5) WITHIN GROUP (ORDER BY acoustic_volume)] AS medians
      FROM sound_profile_votes v JOIN "AspNetUsers" u ON u.id = v.user_id
      WHERE guitar_id = {guitarId} AND NOT u.exclude_votes
      """).SingleAsync(cancellationToken);
    return traits.Select((trait, index) => new
    {
      Trait = trait,
      Summary = new SoundProfileTraitDto(row.Counts[index], row.Averages[index], row.Medians[index])
    }).ToDictionary(item => item.Trait, item => item.Summary);
  }

  public Task<PagedList<SoundProfileVoteDto>> GetAllAsync(int guitarId, SoundProfileParams parameters, bool moderator = false)
  {
    return PagedList<SoundProfileVoteDto>.CreateAsync(
      Project(guitarId, moderator).OrderByDescending(v => v.UpdatedAt).ThenByDescending(v => v.UserId), parameters.Page, parameters.PageSize);
  }

  public Task<PagedList<GuitarReviewExcerptDto>> GetReviewExcerptsAsync(int guitarId, SoundProfileParams parameters, bool moderator)
    => PagedList<GuitarReviewExcerptDto>.CreateAsync(context.GuitarReviews
      .Where(v => v.GuitarId == guitarId && (moderator || !v.IsHidden))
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
    var reviews = context.GuitarReviews.Where(review => review.GuitarId == guitarId && (includeHidden || !review.IsHidden));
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
    await context.Database.ExecuteSqlAsync($"""
      INSERT INTO sound_profile_votes
        (guitar_id, user_id, updated_at, tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume)
      VALUES ({guitarId}, {userId}, {DateTime.UtcNow}, {input.Tone}, {input.Sustain}, {input.Attack},
        {input.NoteSeparation}, {input.Overtones}, {input.Fullness}, {input.DynamicRange}, {input.AcousticVolume})
      ON CONFLICT (guitar_id, user_id) DO UPDATE SET
        updated_at = EXCLUDED.updated_at, tone = EXCLUDED.tone, sustain = EXCLUDED.sustain,
        attack = EXCLUDED.attack, note_separation = EXCLUDED.note_separation, overtones = EXCLUDED.overtones,
        fullness = EXCLUDED.fullness, dynamic_range = EXCLUDED.dynamic_range, acoustic_volume = EXCLUDED.acoustic_volume
      """, cancellationToken);
  }

  public async Task SaveReviewAsync(int guitarId, int userId, string review, CancellationToken cancellationToken)
    => await context.Database.ExecuteSqlAsync($"""
      INSERT INTO guitar_reviews (guitar_id, user_id, updated_at, review, is_hidden)
      VALUES ({guitarId}, {userId}, {DateTime.UtcNow}, {review}, FALSE)
      ON CONFLICT (guitar_id, user_id) DO UPDATE SET updated_at = EXCLUDED.updated_at, review = EXCLUDED.review
      """, cancellationToken);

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

  private sealed class AggregateRow
  {
    public int[] Counts { get; set; } = [];
    public double?[] Averages { get; set; } = [];
    public double?[] Medians { get; set; } = [];
  }
}
