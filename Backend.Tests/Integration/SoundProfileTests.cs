using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class SoundProfileTests : ApiTest
{
  private static readonly string[] traits =
    ["tone", "sustain", "attack", "noteSeparation", "overtones", "fullness", "dynamicRange", "acousticVolume"];

  [Fact]
  public async Task Summary_uses_independent_counts_means_and_medians_and_replacement_preserves_null_and_zero()
  {
    var guitar = await Guitar();
    using var first = await Member("First");
    using var second = await Member("Second");
    using var third = await Member("Third");
    Assert.All((await Summary(guitar)).Values, value => Assert.Equal(new(0, null, null), value));
    Assert.Null((await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile);

    await Save(first, guitar, new { tone = -5, sustain = 0, attack = 5, noteSeparation = -5, overtones = 0, fullness = 5, dynamicRange = -5, acousticVolume = 5 });
    var single = await Summary(guitar);
    for (var index = 0; index < traits.Length; index++)
    {
      double[] values = [-5, 0, 5, -5, 0, 5, -5, 5];
      Assert.Equal(new(1, values[index], values[index]), single[traits[index]]);
    }

    await Save(second, guitar, new { tone = 5, sustain = 5 });
    await Save(third, guitar, new { tone = 5 });
    var summary = await Summary(guitar);
    Assert.Equal(3, summary["tone"].Count);
    Assert.Equal(5d / 3, summary["tone"].Average);
    Assert.Equal(5, summary["tone"].Median);
    Assert.Equal(new(2, 2.5, 2.5), summary["sustain"]);

    // Omitted traits clear the prior answers; they do not become midpoint votes.
    await Save(first, guitar, new { tone = 0 });
    var mine = (await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)0, mine.Tone);
    Assert.Null(mine.Sustain);
    Assert.Null(mine.Attack);
    summary = await Summary(guitar);
    Assert.Equal(3, summary["tone"].Count);
    Assert.Equal(10d / 3, summary["tone"].Average);
    Assert.Equal(5, summary["tone"].Median);
    Assert.Equal(new(1, 5, 5), summary["sustain"]);
    Assert.All(traits.Skip(2), trait => Assert.Equal(new(0, null, null), summary[trait]));

    await Status(await first.DeleteAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal(new(2, 5, 5), (await Summary(guitar))["tone"]);
    Assert.Null((await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile);
  }

  [Fact]
  public async Task Profiles_are_public_attributed_paginated_scoped_and_exclude_private_account_data()
  {
    var guitar = await Guitar();
    var otherGuitar = await Guitar("Other model");
    using var first = await Member("PublicFirst");
    using var second = await Member("PublicSecond");
    await Save(first, guitar, new { tone = -5 });
    await Save(second, guitar, new { overtones = 0 });
    await Save(first, otherGuitar, new { tone = 5 });
    var ids = new List<int>();
    for (var page = 1; page <= 2; page++)
    {
      using var response = await Anonymous.GetAsync($"{Url(guitar)}?page={page}&pageSize=1", TestContext.Current.CancellationToken);
      var profile = Assert.Single(await Read<JsonElement[]>(response));
      ids.Add(profile.GetProperty("userId").GetInt32());
      Assert.Equal(page == 1 ? "PublicSecond" : "PublicFirst", profile.GetProperty("username").GetString());
      Assert.Equal(page == 1 ? JsonValueKind.Null : JsonValueKind.Number, profile.GetProperty("tone").ValueKind);
      Assert.True(profile.GetProperty("updatedAt").GetDateTime() > DateTime.UtcNow.AddMinutes(-5));
      Assert.Equal(traits.Append("userId").Append("username").Append("updatedAt").Order(),
        profile.EnumerateObject().Select(property => property.Name).Order());
      var header = JsonSerializer.Deserialize<JsonElement>(response.Headers.GetValues("Pagination").Single());
      Assert.Equal(page, header.GetProperty("currentPage").GetInt32());
      Assert.Equal(2, header.GetProperty("totalItems").GetInt32());
      Assert.Equal(2, header.GetProperty("totalPages").GetInt32());
    }
    Assert.True(ids[0] > ids[1]);
    Assert.Empty(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync($"{Url(guitar)}?page=3&pageSize=1", TestContext.Current.CancellationToken)));
    Assert.Equal(new(1, 5, 5), (await Summary(otherGuitar))["tone"]);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}?pageSize=51", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}?page=0", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Writes_require_authentication_and_validate_all_traits_without_changing_a_saved_profile()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Status(await Anonymous.PutAsJsonAsync($"{Url(guitar)}/mine", new { tone = 1 }, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await Anonymous.DeleteAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Save(author, guitar, new { tone = 0, userId = int.MaxValue, username = "Impersonated" });
    foreach (var trait in traits)
    {
      foreach (var invalid in new object[] { -6, 6, 0.5 })
        await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine",
          new Dictionary<string, object> { [trait] = invalid }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    }
    await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine", new { }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var profile = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Author", profile.Username);
    Assert.Equal((short)0, profile.Tone);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
    foreach (var suffix in new[] { "", "/summary", "/mine" })
      await Status(await author.GetAsync($"{Url(int.MaxValue)}{suffix}", TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await author.PutAsJsonAsync($"{Url(int.MaxValue)}/mine", new { tone = 0 }, TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
  }

  [Fact]
  public async Task Only_owner_or_moderator_can_remove_a_profile_and_other_guitars_and_contributors_are_preserved()
  {
    var guitar = await Guitar();
    var otherGuitar = await Guitar("Other model");
    using var author = await Member();
    using var stranger = await Member("Stranger");
    using var moderator = await Member("Reviewer", "Moderator");
    await Save(author, guitar, new { tone = -5 });
    await Save(author, otherGuitar, new { tone = 3 });
    await Save(stranger, guitar, new { tone = 5 });
    var ownerId = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.UserId;
    await Status(await stranger.DeleteAsync($"{Url(guitar)}/{ownerId}", TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    Assert.Equal(new(2, 0, 0), (await Summary(guitar))["tone"]);
    await Status(await moderator.DeleteAsync($"{Url(guitar)}/{ownerId}", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal(new(1, 5, 5), (await Summary(guitar))["tone"]);
    Assert.Equal(new(1, 3, 3), (await Summary(otherGuitar))["tone"]);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await stranger.DeleteAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.All((await Summary(guitar)).Values, value => Assert.Equal(new(0, null, null), value));
  }

  [Fact]
  public async Task Simultaneous_first_saves_replace_one_whole_profile_instead_of_adding_votes()
  {
    var guitar = await Guitar();
    using var author = await Member();
    var responses = await Task.WhenAll(
      author.PutAsJsonAsync($"{Url(guitar)}/mine", new { tone = -5, sustain = -5 }, TestContext.Current.CancellationToken),
      author.PutAsJsonAsync($"{Url(guitar)}/mine", new { tone = 5, sustain = 5 }, TestContext.Current.CancellationToken));
    foreach (var response in responses) await Status(response, HttpStatusCode.OK);
    var profile = Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    Assert.Contains(profile.Tone, new short?[] { -5, 5 });
    Assert.Equal(profile.Tone, profile.Sustain);
    Assert.Equal(1, (await Summary(guitar))["tone"].Count);
    await InDatabase(async db => Assert.Equal(1, await db.SoundProfileVotes.CountAsync(TestContext.Current.CancellationToken)));
  }

  [Theory]
  [InlineData(nameof(SoundProfileVote.Tone))]
  [InlineData(nameof(SoundProfileVote.Sustain))]
  [InlineData(nameof(SoundProfileVote.Attack))]
  [InlineData(nameof(SoundProfileVote.NoteSeparation))]
  [InlineData(nameof(SoundProfileVote.Overtones))]
  [InlineData(nameof(SoundProfileVote.Fullness))]
  [InlineData(nameof(SoundProfileVote.DynamicRange))]
  [InlineData(nameof(SoundProfileVote.AcousticVolume))]
  public async Task PostgreSQL_enforces_each_trait_range_and_preserves_a_valid_midpoint(string property)
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Save(author, guitar, new { tone = 0 });
    await InDatabase(async db =>
    {
      var profile = await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken);
      db.Entry(profile).Property(property).CurrentValue = (short)6;
      var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(TestContext.Current.CancellationToken));
      Assert.Equal(PostgresErrorCodes.CheckViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
    });
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
  }

  [Fact]
  public async Task PostgreSQL_enforces_unique_required_ownership_nonempty_profiles_and_cascades()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Save(author, guitar, new { tone = -5 });
    var ownerId = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.UserId;
    foreach (var failure in new[] { "duplicate", "missing-owner", "empty" })
    {
      await InDatabase(async db =>
      {
        db.SoundProfileVotes.Add(new SoundProfileVote
        {
          GuitarId = guitar,
          UserId = failure == "missing-owner" ? int.MaxValue : ownerId,
          Tone = failure == "empty" ? null : (short)-5,
          UpdatedAt = DateTime.UtcNow
        });
        var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(TestContext.Current.CancellationToken));
        Assert.Equal(failure switch
        {
          "duplicate" => PostgresErrorCodes.UniqueViolation,
          "missing-owner" => PostgresErrorCodes.ForeignKeyViolation,
          _ => PostgresErrorCodes.CheckViolation
        }, Assert.IsType<PostgresException>(error.InnerException).SqlState);
      });
    }
    await InDatabase(async db =>
    {
      await db.Users.Where(u => u.Id == ownerId).ExecuteDeleteAsync(TestContext.Current.CancellationToken);
      Assert.Empty(await db.SoundProfileVotes.ToListAsync(TestContext.Current.CancellationToken));
    });
  }

  [Fact]
  public async Task Migration_preserves_existing_history_and_deferred_constraints_and_refuses_lossy_conversion_or_rollback()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(false);
    await using var db = database.CreateContext();
    var migrator = db.GetService<IMigrator>();
    const string previous = "20261211214710_GuitaristRelationshipDates";
    await migrator.MigrateAsync(previous, TestContext.Current.CancellationToken);
    var guitar = new Guitar { Name = "Existing model" };
    db.Guitars.Add(guitar);
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await db.Database.ExecuteSqlAsync($"""
      INSERT INTO sound_profile_votes (guitar_id, attack_slow_fast, body_thin_full, clarity_muddy_clear,
        dynamic_range_small_large, sustain_short_long, tone_bright_warm, volume_quiet_loud, created_at)
      VALUES ({guitar.Id}, 1, 2, 3, 4, 5, 6, 7, {DateTime.UtcNow})
      """, TestContext.Current.CancellationToken);
    await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(1, await db.Database.SqlQuery<int>($"SELECT count(*)::int AS \"Value\" FROM sound_profile_votes")
      .SingleAsync(TestContext.Current.CancellationToken));
    await db.Database.ExecuteSqlAsync($"DELETE FROM sound_profile_votes", TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(cancellationToken: TestContext.Current.CancellationToken);
    db.Users.Add(new User { Id = 123, UserName = "Existing contributor" });
    db.SoundProfileVotes.Add(new SoundProfileVote { GuitarId = guitar.Id, UserId = 123, Tone = 0, UpdatedAt = DateTime.UtcNow });
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(previous, TestContext.Current.CancellationToken));
    Assert.Equal((short)0, (await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken)).Tone);
    await db.SoundProfileVotes.ExecuteDeleteAsync(TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(previous, TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.True(await db.Guitars.AnyAsync(g => g.Id == guitar.Id, TestContext.Current.CancellationToken));
    Assert.Equal(2, await db.Database.SqlQuery<int>($"""
      SELECT count(*)::int AS "Value" FROM pg_constraint
      WHERE conname IN ('uq_guitarists_guitars_primary', 'uq_guitarist_revisions_guitars_primary')
        AND condeferrable AND condeferred
      """).SingleAsync(TestContext.Current.CancellationToken));
  }

  private async Task<int> Guitar(string name = "Sound profile model")
  {
    var guitar = new Guitar { Name = name };
    await InDatabase(async db =>
    {
      db.Guitars.Add(guitar);
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    return guitar.Id;
  }

  private static string Url(int guitarId) => $"/api/guitars/{guitarId}/sound-profiles";
  private async Task<Dictionary<string, SoundProfileTraitDto>> Summary(int guitarId)
  {
    var response = await Anonymous.GetAsync($"{Url(guitarId)}/summary", TestContext.Current.CancellationToken);
    Assert.True(response.IsSuccessStatusCode, string.Join(Environment.NewLine, Factory.Logs.Exceptions));
    return await Read<Dictionary<string, SoundProfileTraitDto>>(response);
  }

  private static async Task Save(HttpClient client, int guitarId, object input)
    => await Status(await client.PutAsJsonAsync($"{Url(guitarId)}/mine", input, TestContext.Current.CancellationToken), HttpStatusCode.OK);
}
