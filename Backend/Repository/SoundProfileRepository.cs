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
    => PagedList<GuitarReviewExcerptDto>.CreateAsync(context.SoundProfileVotes
      .Where(v => v.GuitarId == guitarId && v.Review != null && (moderator || !v.IsHidden))
      .OrderByDescending(v => v.UpdatedAt).ThenByDescending(v => v.UserId)
      .Select(v => new GuitarReviewExcerptDto
      {
        UserId = v.UserId,
        Username = v.User.UserName,
        UpdatedAt = v.UpdatedAt,
        Excerpt = v.Review!.Substring(0, GuitarReviewExcerptDto.ExcerptLength),
        HasMore = v.Review.Length > GuitarReviewExcerptDto.ExcerptLength,
        IsHidden = moderator ? v.IsHidden : null
      }), parameters.Page, parameters.PageSize);

  public Task<GuitarReviewDto?> GetReviewAsync(int guitarId, int userId, bool includeHidden, CancellationToken cancellationToken)
    => Project(guitarId, includeHidden).Where(v => v.UserId == userId && v.Review != null)
      .Select(v => new GuitarReviewDto
      {
        UserId = v.UserId,
        Username = v.Username,
        UpdatedAt = v.UpdatedAt,
        Review = v.Review!,
        IsHidden = v.IsHidden,
        RowVersion = v.RowVersion,
        SoundProfile = v.Tone != null || v.Sustain != null || v.Attack != null || v.NoteSeparation != null
          || v.Overtones != null || v.Fullness != null || v.DynamicRange != null || v.AcousticVolume != null
          ? new SoundProfileInput
          {
            Tone = v.Tone,
            Sustain = v.Sustain,
            Attack = v.Attack,
            NoteSeparation = v.NoteSeparation,
            Overtones = v.Overtones,
            Fullness = v.Fullness,
            DynamicRange = v.DynamicRange,
            AcousticVolume = v.AcousticVolume
          } : null
      }).SingleOrDefaultAsync(cancellationToken);

  public async Task<MyGuitarReviewDto> GetMyReviewAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => await context.SoundProfileVotes.Where(v => v.GuitarId == guitarId && v.UserId == userId)
      .Select(v => new MyGuitarReviewDto(v.Review, v.IsHidden)).SingleOrDefaultAsync(cancellationToken)
      ?? new MyGuitarReviewDto(null, false);

  public Task<SoundProfileVoteDto?> GetMineAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => Project(guitarId, true).SingleOrDefaultAsync(v => v.UserId == userId, cancellationToken);

  private IQueryable<SoundProfileVoteDto> Project(int guitarId, bool includeHidden)
    => context.SoundProfileVotes.Where(v => v.GuitarId == guitarId).Select(v => new SoundProfileVoteDto
    {
      UserId = v.UserId,
      Username = v.User.UserName,
      UpdatedAt = v.UpdatedAt,
      Review = includeHidden || !v.IsHidden ? v.Review : null,
      IsHidden = includeHidden ? v.IsHidden : null,
      RowVersion = includeHidden ? v.RowVersion : null,
      Tone = v.Tone,
      Sustain = v.Sustain,
      Attack = v.Attack,
      NoteSeparation = v.NoteSeparation,
      Overtones = v.Overtones,
      Fullness = v.Fullness,
      DynamicRange = v.DynamicRange,
      AcousticVolume = v.AcousticVolume
    });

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
      INSERT INTO sound_profile_votes (guitar_id, user_id, updated_at, review)
      VALUES ({guitarId}, {userId}, {DateTime.UtcNow}, {review})
      ON CONFLICT (guitar_id, user_id) DO UPDATE SET updated_at = EXCLUDED.updated_at, review = EXCLUDED.review
      """, cancellationToken);

  public async Task<bool> RemoveVoteAsync(int guitarId, int userId, CancellationToken cancellationToken)
  {
    var profile = await context.SoundProfileVotes.SingleOrDefaultAsync(v => v.GuitarId == guitarId && v.UserId == userId, cancellationToken);
    if (profile == null || !HasRatings(profile)) return false;
    if (profile.Review == null) context.SoundProfileVotes.Remove(profile);
    else
    {
      profile.Tone = profile.Sustain = profile.Attack = profile.NoteSeparation = null;
      profile.Overtones = profile.Fullness = profile.DynamicRange = profile.AcousticVolume = null;
      profile.UpdatedAt = DateTime.UtcNow;
    }
    await context.SaveChangesAsync(cancellationToken);
    return true;
  }

  public async Task<bool> RemoveReviewAsync(int guitarId, int userId, CancellationToken cancellationToken)
  {
    var profile = await context.SoundProfileVotes.SingleOrDefaultAsync(v => v.GuitarId == guitarId && v.UserId == userId, cancellationToken);
    if (profile?.Review == null) return false;
    if (!HasRatings(profile)) context.SoundProfileVotes.Remove(profile);
    else
    {
      profile.Review = null;
      profile.UpdatedAt = DateTime.UtcNow;
    }
    await context.SaveChangesAsync(cancellationToken);
    return true;
  }

  private static bool HasRatings(SoundProfileVote profile)
    => profile.Tone != null || profile.Sustain != null || profile.Attack != null || profile.NoteSeparation != null
      || profile.Overtones != null || profile.Fullness != null || profile.DynamicRange != null || profile.AcousticVolume != null;

  public async Task<bool> DeleteAsync(int guitarId, int userId, CancellationToken cancellationToken)
    => await context.SoundProfileVotes.Where(v => v.GuitarId == guitarId && v.UserId == userId)
      .ExecuteDeleteAsync(cancellationToken) > 0;

  private sealed class AggregateRow
  {
    public int[] Counts { get; set; } = [];
    public double?[] Averages { get; set; } = [];
    public double?[] Medians { get; set; } = [];
  }
}
