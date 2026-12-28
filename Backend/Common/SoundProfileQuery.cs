using System.Linq.Expressions;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;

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
      ["tone"] = new(guitar => guitar.SoundProfileToneCount, guitar => guitar.SoundProfileToneMedian),
      ["sustain"] = new(guitar => guitar.SoundProfileSustainCount, guitar => guitar.SoundProfileSustainMedian),
      ["attack"] = new(guitar => guitar.SoundProfileAttackCount, guitar => guitar.SoundProfileAttackMedian),
      ["noteSeparation"] = new(guitar => guitar.SoundProfileNoteSeparationCount, guitar => guitar.SoundProfileNoteSeparationMedian),
      ["overtones"] = new(guitar => guitar.SoundProfileOvertonesCount, guitar => guitar.SoundProfileOvertonesMedian),
      ["fullness"] = new(guitar => guitar.SoundProfileFullnessCount, guitar => guitar.SoundProfileFullnessMedian),
      ["dynamicRange"] = new(guitar => guitar.SoundProfileDynamicRangeCount, guitar => guitar.SoundProfileDynamicRangeMedian),
      ["acousticVolume"] = new(guitar => guitar.SoundProfileAcousticVolumeCount, guitar => guitar.SoundProfileAcousticVolumeMedian)
    };

  public static bool HasTrait(string trait) => traits.ContainsKey(trait);

  public static Expression<Func<Guitar, Dictionary<string, SoundProfileTraitDto>>> TraitProjection { get; }
    = guitar => new()
    {
      { "tone", new(guitar.SoundProfileToneCount, guitar.SoundProfileToneAverage, guitar.SoundProfileToneMedian) },
      { "sustain", new(guitar.SoundProfileSustainCount, guitar.SoundProfileSustainAverage, guitar.SoundProfileSustainMedian) },
      { "attack", new(guitar.SoundProfileAttackCount, guitar.SoundProfileAttackAverage, guitar.SoundProfileAttackMedian) },
      { "noteSeparation", new(guitar.SoundProfileNoteSeparationCount, guitar.SoundProfileNoteSeparationAverage, guitar.SoundProfileNoteSeparationMedian) },
      { "overtones", new(guitar.SoundProfileOvertonesCount, guitar.SoundProfileOvertonesAverage, guitar.SoundProfileOvertonesMedian) },
      { "fullness", new(guitar.SoundProfileFullnessCount, guitar.SoundProfileFullnessAverage, guitar.SoundProfileFullnessMedian) },
      { "dynamicRange", new(guitar.SoundProfileDynamicRangeCount, guitar.SoundProfileDynamicRangeAverage, guitar.SoundProfileDynamicRangeMedian) },
      { "acousticVolume", new(guitar.SoundProfileAcousticVolumeCount, guitar.SoundProfileAcousticVolumeAverage, guitar.SoundProfileAcousticVolumeMedian) }
    };

  public static Dictionary<string, SoundProfileTraitDto> EmptyTraits()
    => traits.Keys.ToDictionary(trait => trait, _ => new SoundProfileTraitDto(0, null, null));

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
    Expression<Func<Guitar, bool>> eligible = guitar => guitar.GuitarType == GuitarType.Acoustic || guitar.GuitarType == GuitarType.Classical;
    return Expression.AndAlso(new ReplaceParameter(eligible.Parameters[0], row).Visit(eligible.Body)!, combined!);
  }

  private sealed record TraitAccessors(Expression<Func<Guitar, int>> Count,
    Expression<Func<Guitar, double?>> Median);

  private sealed class ReplaceParameter(ParameterExpression source, Expression target) : ExpressionVisitor
  {
    protected override Expression VisitParameter(ParameterExpression node) => node == source ? target : node;
  }
}
