using System.Linq.Expressions;
using Backend.Data;
using Backend.Entities;
using Backend.Enums;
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

  public static Expression<Func<Guitar, int>> AnswerCount(string trait)
  {
    var property = Properties[trait];
    return guitar => guitar.SoundProfileVotes.Count(vote => vote.User.CountVotes && EF.Property<short?>(vote, property) != null);
  }

  public static Expression<Func<Guitar, double?>> Average(string trait)
  {
    var property = Properties[trait];
    return guitar => guitar.SoundProfileVotes.Where(vote => vote.User.CountVotes)
      .Average(vote => (double?)EF.Property<short?>(vote, property));
  }

  public static Expression<Func<Guitar, double?>> Median(string trait)
  {
    var property = Properties[trait];
    return guitar => guitar.SoundProfileVotes.Where(vote => vote.User.CountVotes && EF.Property<short?>(vote, property) != null)
      .OrderBy(vote => EF.Property<short?>(vote, property))
      .Skip((guitar.SoundProfileVotes.Count(vote => vote.User.CountVotes && EF.Property<short?>(vote, property) != null) - 1) / 2)
      .Take(2 - guitar.SoundProfileVotes.Count(vote => vote.User.CountVotes && EF.Property<short?>(vote, property) != null) % 2)
      .Average(vote => (double?)EF.Property<short?>(vote, property));
  }

  public static Expression Bind(LambdaExpression selector, Expression guitar)
    => new ReplaceParameter(selector.Parameters[0], guitar).Visit(selector.Body)!;

  private sealed class ReplaceParameter(ParameterExpression source, Expression target) : ExpressionVisitor
  {
    protected override Expression VisitParameter(ParameterExpression node) => node == source ? target : node;
  }
}
