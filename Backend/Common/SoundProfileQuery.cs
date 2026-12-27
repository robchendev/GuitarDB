using System.Linq.Expressions;
using Backend.Data;
using Backend.Entities;
using Backend.Common.Params;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Common;

internal static class SoundProfileQuery
{
  public const int MinimumRating = 0;
  public const int MaximumRating = 10;
  public const int BoundPrecision = 3;
  public const int TraitCount = 8;
  public static readonly IReadOnlyDictionary<string, string> Properties = new Dictionary<string, string>(StringComparer.Ordinal)
  {
    ["tone"] = nameof(SoundProfileVote.Tone),
    ["sustain"] = nameof(SoundProfileVote.Sustain),
    ["attack"] = nameof(SoundProfileVote.Attack),
    ["noteSeparation"] = nameof(SoundProfileVote.NoteSeparation),
    ["overtones"] = nameof(SoundProfileVote.Overtones),
    ["fullness"] = nameof(SoundProfileVote.Fullness),
    ["dynamicRange"] = nameof(SoundProfileVote.DynamicRange),
    ["acousticVolume"] = nameof(SoundProfileVote.AcousticVolume)
  };

  public static IQueryable<SoundProfileVote> PublicVotes(DataContext context)
    => context.SoundProfileVotes.EligibleForSoundProfiles().Where(vote => vote.User.CountVotes);

  public static IQueryable<SoundProfileAggregation> Aggregate(IQueryable<SoundProfileVote> votes,
    IEnumerable<string> traits, bool includeAverage)
  {
    var group = Expression.Parameter(typeof(IGrouping<int, SoundProfileVote>), "group");
    var bindings = new List<MemberBinding>
    {
      Expression.Bind(typeof(SoundProfileAggregation).GetProperty(nameof(SoundProfileAggregation.GuitarId))!,
        Expression.Property(group, nameof(IGrouping<int, SoundProfileVote>.Key)))
    };
    foreach (var trait in traits)
    {
      var property = Properties[trait];
      Expression<Func<IGrouping<int, SoundProfileVote>, short?[]>> ratings = values =>
        EF.Functions.ArrayAgg(values.Where(vote => EF.Property<short?>(vote, property) != null)
          .OrderBy(vote => EF.Property<short?>(vote, property)).Select(vote => EF.Property<short?>(vote, property)));
      bindings.Add(Expression.Bind(typeof(SoundProfileAggregation).GetProperty(property)!, Bind(ratings, group)));
      Expression<Func<IGrouping<int, SoundProfileVote>, int>> count = values =>
        values.Count(vote => EF.Property<short?>(vote, property) != null);
      bindings.Add(Expression.Bind(typeof(SoundProfileAggregation).GetProperty(property + "Count")!, Bind(count, group)));
      if (includeAverage)
      {
        Expression<Func<IGrouping<int, SoundProfileVote>, double?>> average =
          values => values.Average(vote => (double?)EF.Property<short?>(vote, property));
        bindings.Add(Expression.Bind(typeof(SoundProfileAggregation).GetProperty(property + "Average")!, Bind(average, group)));
      }
    }
    var projection = Expression.Lambda<Func<IGrouping<int, SoundProfileVote>, SoundProfileAggregation>>(
      Expression.MemberInit(Expression.New(typeof(SoundProfileAggregation)), bindings), group);
    return votes.GroupBy(vote => vote.GuitarId).Select(projection);
  }

  public static Expression Matches(DataContext context, SoundProfileFilter filter, Expression guitar)
  {
    var aggregates = Aggregate(PublicVotes(context), filter.Traits.Select(trait => trait.Trait), includeAverage: false);
    var row = Expression.Parameter(typeof(SoundProfileAggregation), "summary");
    Expression? combined = null;
    foreach (var trait in filter.Traits)
    {
      var ratings = Expression.Property(row, Properties[trait.Trait]);
      var count = Expression.Property(row, Properties[trait.Trait] + "Count");
      var median = Median(ratings, count);
      var minimumAnswers = trait.MinimumAnswers;
      double lower = (double)trait.Lower, upper = (double)trait.Upper;
      Expression<Func<int>> minimumValue = () => minimumAnswers;
      Expression<Func<double?>> lowerValue = () => lower, upperValue = () => upper;
      var predicate = Expression.AndAlso(Expression.GreaterThan(count, Expression.Constant(0)),
        Expression.AndAlso(Expression.GreaterThanOrEqual(count, minimumValue.Body),
          Expression.AndAlso(Expression.GreaterThanOrEqual(median, lowerValue.Body), Expression.LessThanOrEqual(median, upperValue.Body))));
      combined = combined is null ? predicate : filter.Operator == FilterOperator.And
        ? Expression.AndAlso(combined, predicate) : Expression.OrElse(combined, predicate);
    }
    var ids = aggregates.Where(Expression.Lambda<Func<SoundProfileAggregation, bool>>(combined!, row)).Select(summary => summary.GuitarId);
    return Expression.Call(typeof(Queryable), nameof(Queryable.Contains), [typeof(int)], ids.Expression, Expression.Property(guitar, nameof(Guitar.Id)));
  }

  public static Expression<Func<SoundProfileAggregation, SoundProfileTraitDto[]>> SummaryProjection()
  {
    var row = Expression.Parameter(typeof(SoundProfileAggregation), "summary");
    var constructor = typeof(SoundProfileTraitDto).GetConstructor([typeof(int), typeof(double?), typeof(double?)])!;
    var summaries = Properties.Values.Select(property =>
    {
      var ratings = Expression.Property(row, property);
      var count = Expression.Property(row, property + "Count");
      return Expression.New(constructor, count, Expression.Property(row, property + "Average"), Median(ratings, count));
    });
    return Expression.Lambda<Func<SoundProfileAggregation, SoundProfileTraitDto[]>>(
      Expression.NewArrayInit(typeof(SoundProfileTraitDto), summaries), row);
  }

  private static Expression Median(Expression ratings, Expression count)
  {
    var lower = Expression.Divide(Expression.Subtract(count, Expression.Constant(1)), Expression.Constant(2));
    var upper = Expression.Divide(count, Expression.Constant(2));
    var middleSum = Expression.Add(Expression.Convert(Expression.ArrayIndex(ratings, lower), typeof(double?)),
      Expression.Convert(Expression.ArrayIndex(ratings, upper), typeof(double?)));
    return Expression.Divide(middleSum, Expression.Constant((double?)2, typeof(double?)));
  }

  private static Expression Bind(LambdaExpression selector, Expression target)
    => new ReplaceParameter(selector.Parameters[0], target).Visit(selector.Body)!;

  private sealed class ReplaceParameter(ParameterExpression source, Expression target) : ExpressionVisitor
  {
    protected override Expression VisitParameter(ParameterExpression node) => node == source ? target : node;
  }

  internal sealed class SoundProfileAggregation
  {
    public int GuitarId { get; set; }
    public int ToneCount { get; set; }
    public int SustainCount { get; set; }
    public int AttackCount { get; set; }
    public int NoteSeparationCount { get; set; }
    public int OvertonesCount { get; set; }
    public int FullnessCount { get; set; }
    public int DynamicRangeCount { get; set; }
    public int AcousticVolumeCount { get; set; }
    public short?[] Tone { get; set; } = null!;
    public short?[] Sustain { get; set; } = null!;
    public short?[] Attack { get; set; } = null!;
    public short?[] NoteSeparation { get; set; } = null!;
    public short?[] Overtones { get; set; } = null!;
    public short?[] Fullness { get; set; } = null!;
    public short?[] DynamicRange { get; set; } = null!;
    public short?[] AcousticVolume { get; set; } = null!;
    public double? ToneAverage { get; set; }
    public double? SustainAverage { get; set; }
    public double? AttackAverage { get; set; }
    public double? NoteSeparationAverage { get; set; }
    public double? OvertonesAverage { get; set; }
    public double? FullnessAverage { get; set; }
    public double? DynamicRangeAverage { get; set; }
    public double? AcousticVolumeAverage { get; set; }
  }
}
