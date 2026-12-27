using System.Net;
using System.Text.Json;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class SoundProfileSearchTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static object Trait(string trait, decimal lower = 0, decimal upper = 10)
    => new { trait, lower, upper };
  private static object Profile(string operation, params object[] traits)
    => new { field = "soundProfile", value = new { @operator = operation, traits } };
  private static object Group(string operation, params object[] items) => new { @operator = operation, items };
  private async Task<int[]> Matches(object filters, string sort = "newest")
    => (await Read<JsonElement[]>(await Anonymous.GetAsync(
      $"/api/guitars?pageSize=50&sort={sort}&filters={CompactFilters.Encode(filters)}", Ct)))
      .Select(item => item.GetProperty("id").GetInt32()).Order().ToArray();

  private async Task<Guitar> Guitar(short?[] tone, short?[]? attack = null, bool excludedLast = false,
    GuitarType type = GuitarType.Acoustic)
  {
    var guitar = new Guitar { Name = $"Search model {Guid.NewGuid():N}", GuitarType = type };
    for (var index = 0; index < tone.Length; index++)
      guitar.SoundProfileVotes.Add(new SoundProfileVote
      {
        Tone = tone[index],
        Attack = attack?[index],
        User = new User { UserName = $"Voter-{Guid.NewGuid():N}", CountVotes = !excludedLast || index != tone.Length - 1 }
      });
    await InDatabase(async db => { db.Guitars.Add(guitar); await db.SaveChangesAsync(Ct); });
    return guitar;
  }

  [Theory]
  [InlineData("newest")]
  [InlineData("popularity")]
  public async Task Inclusive_median_bounds_use_independent_public_answers_in_both_sorts(string sort)
  {
    var match = await Guitar([0, 2, 10, 10]);
    await Guitar([5, 5, null], [null, null, 5]);
    await Guitar([6], excludedLast: true);
    await Guitar([6, 6, 6], type: GuitarType.SolidBodyElectric);
    Assert.Equal([match.Id], await Matches(Group("and", Profile("and", Trait("tone", 6, 6))), sort));
    Assert.Empty(await Matches(Group("and", Profile("and", Trait("tone", 6.001m, 10))), sort));
    var summary = await Read<Dictionary<string, SoundProfileTraitDto>>(await Anonymous.GetAsync(
      $"/api/guitars/{match.Id}/sound-profiles/summary", Ct));
    Assert.Equal(new(4, 5.5, 6), summary["tone"]);
  }

  [Fact]
  public async Task Internal_AND_OR_and_outer_OR_combine_whole_trait_conditions()
  {
    var both = await Guitar([6, 6, 6, null, null], [null, null, 2, 2, 2]);
    var toneOnly = await Guitar([6, 6, 6]);
    var electric = await Guitar([], type: GuitarType.SolidBodyElectric);
    var tone = Trait("tone", 6, 6);
    var attack = Trait("attack", 2, 2);
    Assert.Equal([both.Id], await Matches(Group("and", Profile("and", tone, attack))));
    Assert.Equal(new[] { both.Id, toneOnly.Id }.Order(), await Matches(Group("and", Profile("or", tone, attack))));
    Assert.Equal(new[] { both.Id, electric.Id }.Order(), await Matches(Group("or",
      Profile("and", tone, attack), new { field = "guitarType", value = (int)GuitarType.SolidBodyElectric })));
  }

  [Fact]
  public async Task Type_publication_immediately_changes_profile_eligibility_and_public_counts()
  {
    var guitar = await Guitar([4]);
    await InDatabase(db => db.Guitars.Where(entity => entity.Id == guitar.Id)
      .ExecuteUpdateAsync(setters => setters.SetProperty(entity => entity.GuitarType, GuitarType.SolidBodyElectric), Ct));
    var profile = Profile("and", Trait("tone", 4, 4));
    Assert.Empty(await Matches(Group("and", profile)));
    var alternative = Group("or", profile, new { field = "guitarType", value = (int)GuitarType.SolidBodyElectric });
    Assert.Equal([guitar.Id], await Matches(alternative, "popularity"));
    var results = await Read<JsonElement[]>(await Anonymous.GetAsync(
      $"/api/guitars?sort=popularity&filters={CompactFilters.Encode(alternative)}", Ct));
    Assert.Equal(0, Assert.Single(results).GetProperty("votes").GetInt32());
  }

  [Fact]
  public async Task Separate_sound_profile_filters_combine_their_own_ranges_and_answer_minima()
  {
    var warm = await Guitar([2, 2, 2]);
    var bright = await Guitar([8, 8]);
    var warmFilter = Profile("and", Trait("tone", 2, 2));
    var brightFilter = Profile("and", Trait("tone", 8, 8));
    Assert.Equal(new[] { warm.Id, bright.Id }.Order(), await Matches(Group("or", warmFilter, brightFilter)));
    Assert.Empty(await Matches(Group("and", warmFilter, brightFilter)));
  }

  [Fact]
  public async Task Nested_profile_groups_preserve_scalar_alternatives_and_independent_ranges()
  {
    await Guitar([2, 2, 2]);
    var bright = await Guitar([8, 8]);
    await Guitar([], type: GuitarType.SolidBodyElectric);
    var warmFilter = Profile("and", Trait("tone", 2, 2));
    var brightFilter = Profile("and", Trait("tone", 8, 8));
    Assert.Equal([bright.Id], await Matches(Group("and",
      Group("or", warmFilter, brightFilter),
      Group("or", brightFilter, new { field = "guitarType", value = (int)GuitarType.SolidBodyElectric }))));
  }

  [Fact]
  public async Task Compact_decimal_filters_keep_precision_beyond_sound_profile_bounds()
  {
    var guitar = await Guitar([]);
    await InDatabase(async db =>
    {
      db.Guitars.Attach(guitar);
      guitar.ScaleLength = 648.125m;
      await db.SaveChangesAsync(Ct);
    });
    Assert.Equal([guitar.Id], await Matches(Group("and",
      new { field = "scaleLength", value = 648.12499999999999999999999999m, comparison = "gt" })));
    Assert.Empty(await Matches(Group("and",
      new { field = "scaleLength", value = 648.12500000000000000000000001m, comparison = "gt" })));
  }

  [Fact]
  public async Task Public_review_count_includes_zero_and_all_guitar_types_without_hidden_reviews()
  {
    var electric = await Guitar([], type: GuitarType.SolidBodyElectric);
    var acoustic = await Guitar([]);
    await InDatabase(async db =>
    {
      db.GuitarReviews.AddRange(
        new GuitarReview { GuitarId = electric.Id, Review = "Public", User = new User { UserName = "Public", CountVotes = false } },
        new GuitarReview { GuitarId = electric.Id, Review = "Hidden", IsHidden = true, User = new User { UserName = "Hidden1" } },
        new GuitarReview { GuitarId = acoustic.Id, Review = "Hidden", IsHidden = true, User = new User { UserName = "Hidden2" } });
      await db.SaveChangesAsync(Ct);
    });
    Assert.Equal([acoustic.Id], await Matches(Group("and", new { field = "reviewCount", value = 0 })));
    Assert.Equal([electric.Id], await Matches(Group("and", new { field = "reviewCount", value = 1, comparison = "gte" }), "popularity"));
    Assert.Empty(await Matches(Group("and", Profile("and", Trait("tone")))));
  }

  [Theory]
  [InlineData(new short[] { 0 }, 0)]
  [InlineData(new short[] { 0, 1 }, 0.5)]
  [InlineData(new short[] { 0, 1, 10 }, 1)]
  [InlineData(new short[] { 0, 0, 10, 10 }, 5)]
  [InlineData(new short[] { 0, 0, 0, 10, 10 }, 0)]
  public async Task Search_and_summary_share_exact_odd_even_and_duplicate_score_medians(short[] ratings, double median)
  {
    var guitar = await Guitar(ratings.Select(rating => (short?)rating).ToArray());
    Assert.Equal([guitar.Id], await Matches(Group("and", Profile("and", Trait("tone", (decimal)median, (decimal)median)))));
    Assert.Empty(await Matches(Group("and", Profile("and", Trait("tone", (decimal)median + 0.001m, 10)))));
    var summary = await Read<Dictionary<string, SoundProfileTraitDto>>(await Anonymous.GetAsync(
      $"/api/guitars/{guitar.Id}/sound-profiles/summary", Ct));
    Assert.Equal(new(ratings.Length, ratings.Average(rating => (double)rating), median), summary["tone"]);
    Assert.Equal(new(0, null, null), summary["attack"]);
  }

  [Theory]
  [InlineData("015800")]
  [InlineData("015802000000")]
  [InlineData("0158010Y0i-XPL")]
  [InlineData("015801800")]
  [InlineData("0158010?00")]
  public async Task Invalid_compound_filters_are_rejected(string value)
  {
    await Status(await Anonymous.GetAsync($"/api/guitars?filters={value}", Ct), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Configured_minimum_requires_public_answers_with_a_real_median()
  {
    using var configuration = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "config", "search.json")));
    var required = Math.Max(1, configuration.RootElement.GetProperty("soundProfileMinimumVotes").GetInt32());
    var zero = await Guitar(Enumerable.Repeat<short?>(0, required).ToArray());
    await Guitar(Enumerable.Repeat<short?>(null, required).ToArray(), Enumerable.Repeat<short?>(0, required).ToArray());
    await Guitar(Enumerable.Repeat<short?>(0, required).ToArray(), excludedLast: true);
    await Guitar(Enumerable.Repeat<short?>(0, required).ToArray(), type: GuitarType.SolidBodyElectric);
    Assert.Equal([zero.Id], await Matches(Group("and", Profile("and", Trait("tone", 0, 0)))));
  }
}
