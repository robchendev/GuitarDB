using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Controllers;
using Backend.DTOs;
using Backend.Entities;
using Backend.RateLimiting;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class SoundProfileTests : ApiTest
{
  private static readonly string[] traits =
    ["tone", "sustain", "attack", "noteSeparation", "overtones", "fullness", "dynamicRange", "acousticVolume"];

  [Fact]
  public async Task Summary_uses_global_request_limit_without_consuming_guitar_detail_reads()
  {
    var guitar = await Guitar();
    for (var request = 0; request < 15; request++)
    {
      await Status(await Anonymous.GetAsync($"/api/guitars/{guitar}", TestContext.Current.CancellationToken), HttpStatusCode.OK);
      await Status(await Anonymous.GetAsync($"{Url(guitar)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.OK);
    }
    await Status(await Anonymous.GetAsync($"/api/guitars/{guitar}", TestContext.Current.CancellationToken), HttpStatusCode.TooManyRequests);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.OK);

    var endpoints = Factory.Services.GetRequiredService<EndpointDataSource>().Endpoints;
    var detail = Assert.Single(endpoints, endpoint => endpoint.Metadata.GetMetadata<ControllerActionDescriptor>()
      is { ControllerName: "Guitars", ActionName: nameof(GuitarsController.GetById) });
    var summary = Assert.Single(endpoints, endpoint => endpoint.Metadata.GetMetadata<ControllerActionDescriptor>()
      is { ControllerName: "SoundProfiles", ActionName: nameof(SoundProfilesController.Summary) });
    Assert.Equal(ApiRateLimitScope.Detail, detail.Metadata.GetMetadata<ApiRateLimitMetadata>()?.Scope);
    Assert.Null(summary.Metadata.GetMetadata<ApiRateLimitMetadata>());

    using var globalHost = new ApiFactory(Database.ConnectionString);
    using var client = globalHost.CreateClient();
    for (var request = 0; request < 60; request++)
      await Status(await client.GetAsync($"{Url(guitar)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await client.GetAsync($"{Url(guitar)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.TooManyRequests);
  }

  [Fact]
  public async Task Summary_uses_independent_counts_means_and_medians_and_replacement_preserves_null_and_zero()
  {
    var guitar = await Guitar();
    using var first = await Member("First");
    using var second = await Member("Second");
    using var third = await Member("Third");
    Assert.All((await Summary(guitar)).Values, value => Assert.Equal(new(0, null, null), value));
    Assert.Null((await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile);

    await Save(first, guitar, new { tone = 0, sustain = 0, attack = 10, noteSeparation = 0, overtones = 5, fullness = 10, dynamicRange = 0, acousticVolume = 10 });
    var single = await Summary(guitar);
    for (var index = 0; index < traits.Length; index++)
    {
      double[] values = [0, 0, 10, 0, 5, 10, 0, 10];
      Assert.Equal(new(1, values[index], values[index]), single[traits[index]]);
    }

    await Save(second, guitar, new { tone = 10, sustain = 10 });
    await Save(third, guitar, new { tone = 10 });
    var summary = await Summary(guitar);
    Assert.Equal(3, summary["tone"].Count);
    Assert.Equal(20d / 3, summary["tone"].Average);
    Assert.Equal(10, summary["tone"].Median);
    Assert.Equal(new(2, 5, 5), summary["sustain"]);

    // Omitted traits clear the prior answers; they do not become midpoint votes.
    await Save(first, guitar, new { tone = 5 });
    var mine = (await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)5, mine.Tone);
    Assert.Null(mine.Sustain);
    Assert.Null(mine.Attack);
    summary = await Summary(guitar);
    Assert.Equal(3, summary["tone"].Count);
    Assert.Equal(25d / 3, summary["tone"].Average);
    Assert.Equal(10, summary["tone"].Median);
    Assert.Equal(new(1, 10, 10), summary["sustain"]);
    Assert.All(traits.Skip(2), trait => Assert.Equal(new(0, null, null), summary[trait]));

    await Status(await first.DeleteAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal(new(2, 10, 10), (await Summary(guitar))["tone"]);
    Assert.Null((await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile);
  }

  [Fact]
  public async Task Profiles_are_public_attributed_paginated_scoped_and_exclude_private_account_data()
  {
    var guitar = await Guitar();
    var otherGuitar = await Guitar("Other model");
    using var first = await Member("PublicFirst");
    using var second = await Member("PublicSecond");
    await Save(first, guitar, new { tone = 0 });
    await Save(second, guitar, new { overtones = 0 });
    await Save(first, otherGuitar, new { tone = 10 });
    await Save(first, guitar, new { tone = 0 });
    var ids = new List<int>();
    var dates = new List<DateTime>();
    for (var page = 1; page <= 2; page++)
    {
      using var response = await Anonymous.GetAsync($"{Url(guitar)}?page={page}&pageSize=1", TestContext.Current.CancellationToken);
      var profile = Assert.Single(await Read<JsonElement[]>(response));
      ids.Add(profile.GetProperty("userId").GetInt32());
      dates.Add(profile.GetProperty("updatedAt").GetDateTime());
      Assert.Equal(page == 1 ? "PublicFirst" : "PublicSecond", profile.GetProperty("username").GetString());
      Assert.Equal(page == 1 ? JsonValueKind.Number : JsonValueKind.Null, profile.GetProperty("tone").ValueKind);
      Assert.True(dates[^1] > DateTime.UtcNow.AddMinutes(-5));
      Assert.Equal(traits.Append("review").Append("userId").Append("username").Append("updatedAt").Order(),
        profile.EnumerateObject().Select(property => property.Name).Order());
      var header = JsonSerializer.Deserialize<JsonElement>(response.Headers.GetValues("Pagination").Single());
      Assert.Equal(page, header.GetProperty("currentPage").GetInt32());
      Assert.Equal(2, header.GetProperty("totalItems").GetInt32());
      Assert.Equal(2, header.GetProperty("totalPages").GetInt32());
    }
    Assert.True(ids[0] < ids[1]);
    Assert.True(dates[0] > dates[1]);
    Assert.Empty(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync($"{Url(guitar)}?page=3&pageSize=1", TestContext.Current.CancellationToken)));
    Assert.Equal(new(1, 10, 10), (await Summary(otherGuitar))["tone"]);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}?pageSize=51", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}?page=0", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);

    await InDatabase(async db => await db.SoundProfileVotes.Where(v => v.GuitarId == guitar)
      .ExecuteUpdateAsync(update => update.SetProperty(v => v.UpdatedAt, dates[0]), TestContext.Current.CancellationToken));
    for (var page = 1; page <= 2; page++)
    {
      var profile = Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(
        $"{Url(guitar)}?page={page}&pageSize=1", TestContext.Current.CancellationToken)));
      Assert.Equal(ids[2 - page], profile.UserId);
      Assert.Equal(dates[0], profile.UpdatedAt);
    }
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
      foreach (var invalid in new object[] { -1, 11, 0.5 })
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
    await Save(author, guitar, new { tone = 0 });
    await Save(author, otherGuitar, new { tone = 3 });
    await Save(stranger, guitar, new { tone = 10 });
    var ownerId = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.UserId;
    await Status(await stranger.DeleteAsync($"{Url(guitar)}/{ownerId}", TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    Assert.Equal(new(2, 5, 5), (await Summary(guitar))["tone"]);
    await Status(await moderator.DeleteAsync($"{Url(guitar)}/{ownerId}", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal(new(1, 10, 10), (await Summary(guitar))["tone"]);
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
      author.PutAsJsonAsync($"{Url(guitar)}/mine", new { tone = 0, sustain = 0 }, TestContext.Current.CancellationToken),
      author.PutAsJsonAsync($"{Url(guitar)}/mine", new { tone = 10, sustain = 10 }, TestContext.Current.CancellationToken));
    foreach (var response in responses) await Status(response, HttpStatusCode.OK);
    var profile = Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    Assert.Contains(profile.Tone, new short?[] { 0, 10 });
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
    await Save(author, guitar, new { tone = 5 });
    foreach (var invalid in new short[] { -1, 11 })
    {
      await InDatabase(async db =>
      {
        var profile = await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken);
        db.Entry(profile).Property(property).CurrentValue = invalid;
        var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(TestContext.Current.CancellationToken));
        Assert.Equal(PostgresErrorCodes.CheckViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
      });
    }
    Assert.Equal(new(1, 5, 5), (await Summary(guitar))["tone"]);
  }

  [Fact]
  public async Task PostgreSQL_enforces_unique_required_ownership_nonempty_profiles_and_cascades()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Save(author, guitar, new { tone = 0 });
    var ownerId = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.UserId;
    foreach (var failure in new[] { "duplicate", "missing-owner", "empty" })
    {
      await InDatabase(async db =>
      {
        db.SoundProfileVotes.Add(new SoundProfileVote
        {
          GuitarId = guitar,
          UserId = failure == "missing-owner" ? int.MaxValue : ownerId,
          Tone = failure == "empty" ? null : (short)0,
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
    const string voting = "20261212004335_SoundProfileVoting";
    await migrator.MigrateAsync(previous, TestContext.Current.CancellationToken);
    var guitar = new Guitar { Name = "Existing model" };
    db.Guitars.Add(guitar);
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await db.Database.ExecuteSqlAsync($"""
      INSERT INTO sound_profile_votes (guitar_id, attack_slow_fast, body_thin_full, clarity_muddy_clear,
        dynamic_range_small_large, sustain_short_long, tone_bright_warm, volume_quiet_loud, created_at)
      VALUES ({guitar.Id}, 1, 2, 3, 4, 5, 6, 7, {DateTime.UtcNow})
      """, TestContext.Current.CancellationToken);
    await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(voting, TestContext.Current.CancellationToken));
    Assert.Equal(1, await db.Database.SqlQuery<int>($"SELECT count(*)::int AS \"Value\" FROM sound_profile_votes")
      .SingleAsync(TestContext.Current.CancellationToken));
    await db.Database.ExecuteSqlAsync($"DELETE FROM sound_profile_votes", TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(voting, TestContext.Current.CancellationToken);
    db.Users.Add(new User { Id = 123, UserName = "Existing contributor" });
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await db.Database.ExecuteSqlAsync($"""
      INSERT INTO sound_profile_votes (guitar_id, user_id, updated_at, tone)
      VALUES ({guitar.Id}, 123, {DateTime.UtcNow}, 0)
      """, TestContext.Current.CancellationToken);
    await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(previous, TestContext.Current.CancellationToken));
    Assert.Equal((short)0, await db.SoundProfileVotes.Select(v => v.Tone).SingleAsync(TestContext.Current.CancellationToken));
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

  [Fact]
  public async Task Written_reviews_allow_review_only_profiles_without_changing_trait_counts_and_replace_with_the_profile()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var other = await Member("OtherContributor");
    const string review = "Clear notes and a comfortable neck.\nA useful guitar for quiet practice.";
    await Save(author, guitar, new { review });
    var published = Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    Assert.Equal("Author", published.Username);
    Assert.Equal(review, published.Review);
    Assert.All((await Summary(guitar)).Values, value => Assert.Equal(new(0, null, null), value));

    await Save(other, guitar, new { tone = 0 });
    await Save(author, guitar, new { tone = 10, review = "A revised impression." });
    Assert.Equal(new(2, 5, 5), (await Summary(guitar))["tone"]);
    await Save(author, guitar, new { review = "Review without ratings." });
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Review without ratings.", mine.Review);
    Assert.Null(mine.Tone);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);

    await Save(author, guitar, new { sustain = 2 });
    Assert.Null((await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
    Assert.Equal(new(0, null, null), (await Summary(guitar))["sustain"]);
  }

  [Fact]
  public async Task Review_validation_counts_spaces_rejects_empty_or_oversized_replacements_and_allows_short_reviews()
  {
    var guitar = await Guitar();
    using var author = await Member();
    var maximum = "a" + new string(' ', 9998) + "b";
    await Save(author, guitar, new { review = maximum });
    foreach (var invalid in new[] { "", " \t\r\n", "\u2003\u00a0", " " + maximum })
    {
      await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine", new { review = invalid }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
      Assert.Equal(maximum, mine.Review);
    }
    await Save(author, guitar, new { review = " x " });
    Assert.Equal("x", (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
    await Save(author, guitar, new { tone = 0, review = " \t\r\n" });
    Assert.Null((await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
  }

  [Fact]
  public async Task PostgreSQL_enforces_review_length_and_rejects_whitespace_only_review_profiles()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Save(author, guitar, new { review = "Keep this review." });
    foreach (var invalid in new[] { " \t\r\n", new string('x', 10001) })
    {
      await InDatabase(async db =>
      {
        var profile = await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken);
        profile.Review = invalid;
        var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(TestContext.Current.CancellationToken));
        Assert.Equal(invalid.Length > 10000 ? PostgresErrorCodes.StringDataRightTruncation : PostgresErrorCodes.CheckViolation,
          Assert.IsType<PostgresException>(error.InnerException).SqlState);
      });
    }
    Assert.Equal("Keep this review.", (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
  }

  [Fact]
  public async Task Review_migration_preserves_votes_and_refuses_to_discard_written_reviews()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(false);
    await using var db = database.CreateContext();
    var migrator = db.GetService<IMigrator>();
    const string previous = "20261212004335_SoundProfileVoting";
    const string reviews = "20261212013852_SoundProfileReviews";
    await migrator.MigrateAsync(previous, TestContext.Current.CancellationToken);
    db.Guitars.Add(new Guitar { Id = 123, Name = "Existing reviewed model" });
    db.Users.Add(new User { Id = 123, UserName = "Existing reviewer" });
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await db.Database.ExecuteSqlAsync($"""
      INSERT INTO sound_profile_votes (guitar_id, user_id, updated_at, tone)
      VALUES (123, 123, {DateTime.UtcNow}, 0)
      """, TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(reviews, TestContext.Current.CancellationToken);
    var profile = await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken);
    Assert.Equal((short)0, profile.Tone);
    Assert.Null(profile.Review);
    profile.Review = "Preserve this written review.";
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(previous, TestContext.Current.CancellationToken));
    Assert.Equal(profile.Review, await db.SoundProfileVotes.Select(v => v.Review).SingleAsync(TestContext.Current.CancellationToken));
    profile.Review = null;
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(previous, TestContext.Current.CancellationToken);
    Assert.Equal((short)0, await db.SoundProfileVotes.Select(v => v.Tone).SingleAsync(TestContext.Current.CancellationToken));
    await migrator.MigrateAsync(reviews, TestContext.Current.CancellationToken);
    db.ChangeTracker.Clear();
    profile = await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken);
    Assert.Equal((short)0, profile.Tone);
    Assert.Null(profile.Review);
  }

  [Fact]
  public async Task Uniform_scale_migration_translates_known_signed_votes_and_round_trips_without_changing_reviews_or_unanswered_traits()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(false);
    await using var db = database.CreateContext();
    var migrator = db.GetService<IMigrator>();
    const string previous = "20261212013852_SoundProfileReviews";
    await migrator.MigrateAsync(previous, TestContext.Current.CancellationToken);
    db.Guitars.Add(new Guitar { Id = 123, Name = "Existing rated model" });
    db.Users.AddRange(
      new User { Id = 123, UserName = "Existing rater" },
      new User { Id = 124, UserName = "Review only" });
    db.SoundProfileVotes.AddRange(
      new SoundProfileVote
      {
        GuitarId = 123,
        UserId = 123,
        Tone = -5,
        Sustain = 5,
        Attack = 0,
        NoteSeparation = null,
        Overtones = -4,
        Fullness = 4,
        DynamicRange = -1,
        AcousticVolume = 1,
        Review = "Preserve the review.",
        UpdatedAt = DateTime.UtcNow
      },
      new SoundProfileVote { GuitarId = 123, UserId = 124, Review = "Only a review.", UpdatedAt = DateTime.UtcNow });
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    db.ChangeTracker.Clear();
    var original = await db.SoundProfileVotes.AsNoTracking().OrderBy(v => v.UserId).ToListAsync(TestContext.Current.CancellationToken);
    foreach (var upgrade in new[] { true, false, true })
    {
      await migrator.MigrateAsync(upgrade ? null : previous, TestContext.Current.CancellationToken);
      var converted = await db.SoundProfileVotes.AsNoTracking().OrderBy(v => v.UserId).ToListAsync(TestContext.Current.CancellationToken);
      Assert.Equal(original.Count, converted.Count);
      for (var index = 0; index < original.Count; index++)
      {
        var before = original[index];
        var after = converted[index];
        Assert.Equal(before.Id, after.Id);
        Assert.Equal(before.UserId, after.UserId);
        Assert.Equal(before.GuitarId, after.GuitarId);
        Assert.Equal(before.UpdatedAt, after.UpdatedAt);
        Assert.Equal(before.Review, after.Review);
        Assert.Equal(Ratings(before).Select(value => value + (upgrade ? 5 : 0)), Ratings(after).Select(value => (int?)value));
      }
    }

    static short?[] Ratings(SoundProfileVote value) =>
      [value.Tone, value.Sustain, value.Attack, value.NoteSeparation, value.Overtones, value.Fullness, value.DynamicRange, value.AcousticVolume];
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
