using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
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

  public Task<PagedList<SoundProfileVoteDto>> GetAllAsync(int guitarId, PaginationParams parameters, bool moderator = false)
    => PagedList<SoundProfileVoteDto>.CreateAsync(
      Project(guitarId, moderator).OrderByDescending(v => v.UpdatedAt).ThenByDescending(v => v.UserId),
      parameters.Page, parameters.PageSize);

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

  public async Task SaveAsync(int guitarId, int userId, SoundProfileInput input, CancellationToken cancellationToken)
  {
    // Atomic replacement also handles simultaneous first saves without duplicate contributions.
    var review = string.IsNullOrWhiteSpace(input.Review) ? null : input.Review.Trim();
    await context.Database.ExecuteSqlAsync($"""
      INSERT INTO sound_profile_votes
        (guitar_id, user_id, updated_at, tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume, review)
      VALUES ({guitarId}, {userId}, {DateTime.UtcNow}, {input.Tone}, {input.Sustain}, {input.Attack},
        {input.NoteSeparation}, {input.Overtones}, {input.Fullness}, {input.DynamicRange}, {input.AcousticVolume}, {review})
      ON CONFLICT (guitar_id, user_id) DO UPDATE SET
        updated_at = EXCLUDED.updated_at, tone = EXCLUDED.tone, sustain = EXCLUDED.sustain,
        attack = EXCLUDED.attack, note_separation = EXCLUDED.note_separation, overtones = EXCLUDED.overtones,
        fullness = EXCLUDED.fullness, dynamic_range = EXCLUDED.dynamic_range, acoustic_volume = EXCLUDED.acoustic_volume,
        review = EXCLUDED.review
      """, cancellationToken);
  }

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
