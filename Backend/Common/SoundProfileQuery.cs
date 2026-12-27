using System.Linq.Expressions;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;

namespace Backend.Common;

internal static class SoundProfileQuery
{
  public const int MinimumRating = 0;
  public const int MaximumRating = 10;
  public const int BoundPrecision = 3;
  public const int TraitCount = 8;
  private static readonly IReadOnlyDictionary<string, TraitAccessors> traits =
    new Dictionary<string, TraitAccessors>(StringComparer.Ordinal)
    {
      ["tone"] = new(summary => summary.ToneCount, summary => summary.ToneMedian),
      ["sustain"] = new(summary => summary.SustainCount, summary => summary.SustainMedian),
      ["attack"] = new(summary => summary.AttackCount, summary => summary.AttackMedian),
      ["noteSeparation"] = new(summary => summary.NoteSeparationCount, summary => summary.NoteSeparationMedian),
      ["overtones"] = new(summary => summary.OvertonesCount, summary => summary.OvertonesMedian),
      ["fullness"] = new(summary => summary.FullnessCount, summary => summary.FullnessMedian),
      ["dynamicRange"] = new(summary => summary.DynamicRangeCount, summary => summary.DynamicRangeMedian),
      ["acousticVolume"] = new(summary => summary.AcousticVolumeCount, summary => summary.AcousticVolumeMedian)
    };

  public static bool HasTrait(string trait) => traits.ContainsKey(trait);

  public static IQueryable<GuitarSoundProfileSummary> PublicSummaries(DataContext context)
    => context.GuitarSoundProfileSummaries.Where(summary => context.Guitars.EligibleForSoundProfiles()
      .Any(guitar => guitar.Id == summary.GuitarId));

  public static Dictionary<string, SoundProfileTraitDto> ToTraits(GuitarSoundProfileSummary summary)
    => new()
    {
      ["tone"] = new(summary.ToneCount, summary.ToneAverage, summary.ToneMedian),
      ["sustain"] = new(summary.SustainCount, summary.SustainAverage, summary.SustainMedian),
      ["attack"] = new(summary.AttackCount, summary.AttackAverage, summary.AttackMedian),
      ["noteSeparation"] = new(summary.NoteSeparationCount, summary.NoteSeparationAverage, summary.NoteSeparationMedian),
      ["overtones"] = new(summary.OvertonesCount, summary.OvertonesAverage, summary.OvertonesMedian),
      ["fullness"] = new(summary.FullnessCount, summary.FullnessAverage, summary.FullnessMedian),
      ["dynamicRange"] = new(summary.DynamicRangeCount, summary.DynamicRangeAverage, summary.DynamicRangeMedian),
      ["acousticVolume"] = new(summary.AcousticVolumeCount, summary.AcousticVolumeAverage, summary.AcousticVolumeMedian)
    };

  public static Expression MatchProfile(SoundProfileFilter filter, Expression row)
  {
    Expression? combined = null;
    foreach (var trait in filter.Traits)
    {
      var accessors = traits[trait.Trait];
      var count = new ReplaceParameter(accessors.Count.Parameters[0], row).Visit(accessors.Count.Body)!;
      var median = new ReplaceParameter(accessors.Median.Parameters[0], row).Visit(accessors.Median.Body)!;
      var minimumVotes = SearchConfiguration.SoundProfileMinimumVotes;
      double lower = (double)trait.Lower, upper = (double)trait.Upper;
      Expression<Func<int>> minimumValue = () => minimumVotes;
      Expression<Func<double?>> lowerValue = () => lower, upperValue = () => upper;
      var predicate = Expression.AndAlso(Expression.GreaterThan(count, Expression.Constant(0)),
        Expression.AndAlso(Expression.GreaterThanOrEqual(count, minimumValue.Body),
          Expression.AndAlso(Expression.GreaterThanOrEqual(median, lowerValue.Body), Expression.LessThanOrEqual(median, upperValue.Body))));
      combined = combined is null ? predicate : filter.Operator == FilterOperator.And
        ? Expression.AndAlso(combined, predicate) : Expression.OrElse(combined, predicate);
    }
    return combined!;
  }

  private sealed record TraitAccessors(Expression<Func<GuitarSoundProfileSummary, int>> Count,
    Expression<Func<GuitarSoundProfileSummary, double?>> Median);

  private sealed class ReplaceParameter(ParameterExpression source, Expression target) : ExpressionVisitor
  {
    protected override Expression VisitParameter(ParameterExpression node) => node == source ? target : node;
  }
}
