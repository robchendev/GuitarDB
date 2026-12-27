using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Data.Common;
using Backend.Data;
using Backend.Controllers;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.RateLimiting;
using Microsoft.AspNetCore.Mvc.Controllers;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class SoundProfileTests : ApiTest
{
  private readonly ReviewReadCapture reads = new();
  protected override void ConfigureServices(IServiceCollection services)
    => services.AddDbContext<DataContext>(options => options.AddInterceptors(reads));

  private static readonly string[] traits =
    ["tone", "sustain", "attack", "noteSeparation", "overtones", "fullness", "dynamicRange", "acousticVolume"];
  private static readonly TimeSpan ConcurrentWriteTimeout = TimeSpan.FromSeconds(20);

  [Theory]
  [InlineData(GuitarType.Acoustic, HttpStatusCode.OK)]
  [InlineData(GuitarType.Classical, HttpStatusCode.OK)]
  [InlineData(GuitarType.SolidBodyElectric, HttpStatusCode.BadRequest)]
  [InlineData(GuitarType.HollowOrSemiHollowElectric, HttpStatusCode.BadRequest)]
  public async Task Voting_uses_the_persisted_guitar_family(GuitarType type, HttpStatusCode expected)
  {
    using var author = await Member();
    var input = new Dictionary<string, object>
    {
      ["guitarType"] = (int)type,
      ["name"] = "Eligibility model",
      ["comment"] = "Create guitar for voting"
    };
    if (type == GuitarType.HollowOrSemiHollowElectric)
      input["bodyConstruction"] = (int)GuitarBodyConstruction.Hollow;
    var snapshot = await Submit(author, "guitars", input);
    var guitarId = snapshot.GetProperty("guitarId").GetInt32();
    await Status(await author.PatchAsJsonAsync($"{Url(guitarId)}/mine/vote",
      new { tone = 7, guitarType = (int)GuitarType.Acoustic }, TestContext.Current.CancellationToken), expected);
    await InDatabase(async db => Assert.Equal(expected == HttpStatusCode.OK ? 1 : 0,
      await db.SoundProfileVotes.CountAsync(vote => vote.GuitarId == guitarId, TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Electric_publication_hides_stored_ratings_and_allows_reversion_and_removal()
  {
    const short originalTone = 7;
    using var author = await Member();
    var acoustic = await Submit(author, "guitars", new
    {
      guitarType = (int)GuitarType.Acoustic,
      name = "Type-changing model",
      comment = "Create acoustic"
    });
    var guitarId = acoustic.GetProperty("guitarId").GetInt32();
    await Save(author, guitarId, new { tone = originalTone });
    await SaveReview(author, guitarId, "A useful instrument.");
    var electric = await Submit(author, "guitars", new
    {
      guitarType = (int)GuitarType.SolidBodyElectric,
      name = "Type-changing model",
      baseRevisionId = acoustic.GetProperty("id").GetInt32(),
      comment = "Correct guitar type"
    }, guitarId);
    await Status(await author.PatchAsJsonAsync($"{Url(guitarId)}/mine/vote",
      new { tone = 9 }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await Anonymous.GetAsync($"{Url(guitarId)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await Anonymous.GetAsync(Url(guitarId), TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var mine = await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitarId)}/mine", TestContext.Current.CancellationToken));
    Assert.Null(mine.Profile);
    Assert.True(mine.HasStoredVote);
    var review = Assert.Single(await Read<GuitarReviewExcerptDto[]>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/reviews", TestContext.Current.CancellationToken)));
    var detail = await Read<GuitarReviewDto>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/reviews/{review.UserId}", TestContext.Current.CancellationToken));
    Assert.Equal("A useful instrument.", detail.Review);
    Assert.Null(detail.SoundProfile);
    await InDatabase(async db => Assert.Equal(originalTone,
      (await db.SoundProfileVotes.SingleAsync(TestContext.Current.CancellationToken)).Tone));

    await Submit(author, "guitars", new
    {
      guitarType = (int)GuitarType.Acoustic,
      name = "Type-changing model",
      baseRevisionId = electric.GetProperty("id").GetInt32(),
      comment = "Restore acoustic type"
    }, guitarId);
    Assert.Equal(new(1, originalTone, originalTone), (await Summary(guitarId))["tone"]);
    await Submit(author, "guitars", new
    {
      guitarType = (int)GuitarType.SolidBodyElectric,
      name = "Type-changing model",
      comment = "Change to electric again"
    }, guitarId);
    await Status(await author.DeleteAsync($"{Url(guitarId)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.False((await Read<MySoundProfileDto>(await author.GetAsync(
      $"{Url(guitarId)}/mine", TestContext.Current.CancellationToken))).HasStoredVote);
    Assert.Single(await Read<GuitarReviewExcerptDto[]>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/reviews", TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Vote_racing_with_type_publication_cannot_expose_an_electric_sound_profile()
  {
    using var author = await Member();
    var acoustic = await Submit(author, "guitars", new
    {
      guitarType = (int)GuitarType.Acoustic,
      name = "Concurrent type model",
      comment = "Create acoustic"
    });
    var guitarId = acoustic.GetProperty("guitarId").GetInt32();
    reads.PauseVoteInsert();
    var vote = author.PatchAsJsonAsync($"{Url(guitarId)}/mine/vote",
      new { tone = 7 }, TestContext.Current.CancellationToken);
    await reads.VoteInsertReached.Task.WaitAsync(ConcurrentWriteTimeout, TestContext.Current.CancellationToken);
    try
    {
      await Submit(author, "guitars", new
      {
        guitarType = (int)GuitarType.SolidBodyElectric,
        name = "Concurrent type model",
        baseRevisionId = acoustic.GetProperty("id").GetInt32(),
        comment = "Publish electric"
      }, guitarId);
    }
    finally
    {
      reads.ReleaseVoteInsert();
    }
    using var response = await vote.WaitAsync(ConcurrentWriteTimeout, TestContext.Current.CancellationToken);
    Assert.Contains(response.StatusCode, new[] { HttpStatusCode.OK, HttpStatusCode.Conflict, HttpStatusCode.BadRequest });
    await Status(await author.PatchAsJsonAsync($"{Url(guitarId)}/mine/vote",
      new { tone = 9 }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    Assert.Null((await Read<MySoundProfileDto>(await author.GetAsync(
      $"{Url(guitarId)}/mine", TestContext.Current.CancellationToken))).Profile);
    await Status(await Anonymous.GetAsync($"{Url(guitarId)}/summary",
      TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Summary_uses_global_request_limit_without_consuming_guitar_detail_reads()
  {
    var guitar = await Guitar();
    var limits = Factory.Services.GetRequiredService<IOptions<ApiRateLimitOptions>>().Value;
    for (var request = 0; request < limits.DetailReads.Value; request++)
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
    var globalLimits = globalHost.Services.GetRequiredService<IOptions<ApiRateLimitOptions>>().Value;
    for (var request = 0; request < globalLimits.Requests.Value; request++)
      await Status(await client.GetAsync($"{Url(guitar)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await client.GetAsync($"{Url(guitar)}/summary", TestContext.Current.CancellationToken), HttpStatusCode.TooManyRequests);
  }

  [Fact]
  public async Task Summary_uses_independent_counts_means_and_medians_and_partial_updates_preserve_other_traits()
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

    await Save(first, guitar, new { tone = 5 });
    var mine = (await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)5, mine.Tone);
    Assert.Equal((short)0, mine.Sustain);
    Assert.Equal((short)10, mine.Attack);
    summary = await Summary(guitar);
    Assert.Equal(3, summary["tone"].Count);
    Assert.Equal(25d / 3, summary["tone"].Average);
    Assert.Equal(10, summary["tone"].Median);
    Assert.Equal(new(2, 5, 5), summary["sustain"]);
    Assert.All(traits.Skip(2), trait => Assert.Equal(single[trait], summary[trait]));

    await Status(await first.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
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
    await Status(await Anonymous.PatchAsJsonAsync($"{Url(guitar)}/mine/vote", new { tone = 1 }, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await Anonymous.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await Anonymous.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Save(author, guitar, new { tone = 0, userId = int.MaxValue, username = "Impersonated" });
    foreach (var trait in traits)
    {
      foreach (var invalid in new object[] { -1, 11, 0.5 })
        await Status(await author.PatchAsJsonAsync($"{Url(guitar)}/mine/vote",
          new Dictionary<string, object> { [trait] = invalid }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    }
    await Status(await author.PatchAsJsonAsync($"{Url(guitar)}/mine/vote", new { }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var profile = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Author", profile.Username);
    Assert.Equal((short)0, profile.Tone);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
    foreach (var suffix in new[] { "", "/summary", "/mine" })
      await Status(await author.GetAsync($"{Url(int.MaxValue)}{suffix}", TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await author.PatchAsJsonAsync($"{Url(int.MaxValue)}/mine/vote", new { tone = 0 }, TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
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
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await stranger.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.All((await Summary(guitar)).Values, value => Assert.Equal(new(0, null, null), value));
  }

  [Fact]
  public async Task Simultaneous_first_saves_replace_one_whole_profile_instead_of_adding_votes()
  {
    var guitar = await Guitar();
    using var author = await Member();
    var responses = await Task.WhenAll(
      author.PatchAsJsonAsync($"{Url(guitar)}/mine/vote", new { tone = 0, sustain = 0 }, TestContext.Current.CancellationToken),
      author.PatchAsJsonAsync($"{Url(guitar)}/mine/vote", new { tone = 10, sustain = 10 }, TestContext.Current.CancellationToken));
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
  public async Task Fresh_schema_preserves_deferred_primary_guitar_constraints()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using var db = database.CreateContext();
    Assert.Equal(2, await db.Database.SqlQuery<int>($"""
      SELECT count(*)::int AS "Value" FROM pg_constraint
      WHERE conname IN ('uq_guitarists_guitars_primary', 'uq_guitarist_revisions_guitars_primary')
        AND condeferrable AND condeferred
      """).SingleAsync(TestContext.Current.CancellationToken));
  }

  [Fact]
  public async Task Component_saves_ignore_stale_unrelated_values_instead_of_overwriting_them()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Save(author, guitar, new { tone = 1 });
    await SaveReview(author, guitar, "Initially loaded review");
    var stale = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    await SaveReview(author, guitar, "Newer review");
    await Save(author, guitar, new { tone = 2, review = stale.Review });
    var afterVote = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Newer review", afterVote.Review);
    Assert.Equal((short)2, afterVote.Tone);
    await Save(author, guitar, new { tone = 8 });
    await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine/review",
      new { review = "Independently edited review", tone = stale.Tone },
      TestContext.Current.CancellationToken), HttpStatusCode.OK);
    var afterReview = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Independently edited review", afterReview.Review);
    Assert.Equal((short)8, afterReview.Tone);
  }

  [Fact]
  public async Task Removing_and_rewriting_a_hidden_review_preserves_ratings_and_starts_a_new_review()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await Save(author, guitar, new { tone = 8 });
    await SaveReview(author, guitar, "Hidden review");
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    var reviewPath = $"/api/guitars/{guitar}/reviews/{mine.UserId}";
    var original = await Read<GuitarReviewDto>(await author.GetAsync(reviewPath, TestContext.Current.CancellationToken));
    var comments = $"/api/reviews/{original.Id}/comments";
    var comment = await Read<DiscussionPostLinkDto>(await moderator.PostAsJsonAsync(comments,
      new { body = "A review comment" }, TestContext.Current.CancellationToken), HttpStatusCode.Created);
    var authorInbox = await Read<DiscussionInboxDto>(await author.GetAsync("/api/notifications?unreadOnly=true", TestContext.Current.CancellationToken));
    Assert.Equal(comment.Id, Assert.Single(authorInbox.Items, item => item.ReviewCommented).PostId);
    await SaveReview(author, guitar, "Edited review");
    Assert.Equal(original.Id, (await Read<GuitarReviewDto>(await author.GetAsync(reviewPath, TestContext.Current.CancellationToken))).Id);
    Assert.Equal(comment.Id, Assert.Single((await Read<DiscussionPageDto>(await Anonymous.GetAsync(comments, TestContext.Current.CancellationToken))).Posts).Id);
    mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/reviews/{guitar}/{mine.UserId}",
      new { isHidden = true, mine.RowVersion }, TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    await Status(await moderator.GetAsync(comments, TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)8, mine.Tone);
    Assert.Null(mine.Review);
    await SaveReview(author, guitar, "A new review");
    mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)8, mine.Tone);
    var replacement = await Read<GuitarReviewDto>(await Anonymous.GetAsync(reviewPath, TestContext.Current.CancellationToken));
    Assert.NotEqual(original.Id, replacement.Id);
    Assert.Equal("A new review", replacement.Review);
    Assert.Equal((short)8, Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(
      Url(guitar), TestContext.Current.CancellationToken))).Tone);
  }

  [Fact]
  public async Task Review_index_projects_excerpts_in_SQL_filters_before_pagination_and_details_use_only_the_same_authors_optional_ratings()
  {
    var guitar = await Guitar();
    using var voteOnly = await Member("VoteOnly");
    using var reviewOnly = await Member("ReviewOnly");
    using var both = await Member("Both");
    await Save(voteOnly, guitar, new { tone = 0 });
    await SaveReview(reviewOnly, guitar, "Text without ratings");
    await Save(both, guitar, new { tone = 10 });
    var fullText = new string('a', 300) + "Full review beyond the excerpt.";
    await SaveReview(both, guitar, fullText);
    reads.Commands.Clear();
    var firstResponse = await Anonymous.GetAsync($"/api/guitars/{guitar}/reviews?pageSize=1", TestContext.Current.CancellationToken);
    var firstJson = Assert.Single(await Read<JsonElement[]>(firstResponse));
    Assert.Equal(new[] { "excerpt", "hasMore", "updatedAt", "userId", "username" },
      firstJson.EnumerateObject().Select(p => p.Name).Order());
    Assert.Equal(new string('a', 300), firstJson.GetProperty("excerpt").GetString());
    Assert.True(firstJson.GetProperty("hasMore").GetBoolean());
    var firstId = firstJson.GetProperty("userId").GetInt32();
    var profileReads = reads.Commands.Where(sql => sql.Contains("guitar_reviews", StringComparison.Ordinal)).ToArray();
    Assert.Equal(2, profileReads.Length);
    Assert.Contains(profileReads, sql => System.Text.RegularExpressions.Regex.IsMatch(sql, @"\b(substr|substring)\s*\("));
    Assert.All(traits, trait => Assert.DoesNotContain(trait == "noteSeparation" ? "note_separation" :
      trait == "dynamicRange" ? "dynamic_range" : trait == "acousticVolume" ? "acoustic_volume" : trait,
      string.Join('\n', profileReads), StringComparison.OrdinalIgnoreCase));
    var second = Assert.Single(await Read<GuitarReviewExcerptDto[]>(await Anonymous.GetAsync(
      $"/api/guitars/{guitar}/reviews?pageSize=1&page=2", TestContext.Current.CancellationToken)));
    using var pagination = JsonDocument.Parse(Assert.Single(firstResponse.Headers.GetValues("Pagination")));
    Assert.Equal(2, pagination.RootElement.GetProperty("totalItems").GetInt32());
    Assert.Equal("ReviewOnly", second.Username);
    Assert.Equal("Text without ratings", second.Excerpt);
    Assert.False(second.HasMore);
    var full = await Read<GuitarReviewDto>(await Anonymous.GetAsync($"/api/guitars/{guitar}/reviews/{firstId}", TestContext.Current.CancellationToken));
    Assert.Equal("Both", full.Username);
    Assert.Equal(fullText, full.Review);
    Assert.Equal((short)10, full.SoundProfile?.Tone);
    var textOnly = await Read<GuitarReviewDto>(await Anonymous.GetAsync($"/api/guitars/{guitar}/reviews/{second.UserId}", TestContext.Current.CancellationToken));
    Assert.Null(textOnly.SoundProfile);
    var ownText = await Read<JsonElement>(await both.GetAsync($"/api/guitars/{guitar}/reviews/mine", TestContext.Current.CancellationToken));
    Assert.Equal(new[] { "isHidden", "review" }, ownText.EnumerateObject().Select(p => p.Name).Order());
    Assert.Equal(fullText, ownText.GetProperty("review").GetString());
    await Status(await Anonymous.GetAsync($"/api/guitars/{guitar}/reviews/mine", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await Anonymous.GetAsync($"/api/guitars/{guitar}/reviews?page=0", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var voteAuthor = (await Read<MySoundProfileDto>(await voteOnly.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    await Status(await Anonymous.GetAsync($"/api/guitars/{guitar}/reviews/{voteAuthor.UserId}", TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
  }

  [Fact]
  public async Task Hidden_review_index_and_detail_are_private_until_restored_while_owner_and_staff_can_read_them()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var stranger = await Member("Stranger");
    using var moderator = await Member("Reviewer", "Moderator");
    await SaveReview(author, guitar, "Private hidden text");
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    var path = $"/api/guitars/{guitar}/reviews";
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/reviews/{guitar}/{mine.UserId}",
      new { isHidden = true, mine.RowVersion }, TestContext.Current.CancellationToken), HttpStatusCode.OK);
    foreach (var reader in new[] { Anonymous, stranger })
    {
      Assert.Empty(await Read<GuitarReviewExcerptDto[]>(await reader.GetAsync(path, TestContext.Current.CancellationToken)));
      await Status(await reader.GetAsync($"{path}/{mine.UserId}", TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    }
    Assert.Equal("Private hidden text", (await Read<MyGuitarReviewDto>(await author.GetAsync($"{path}/mine", TestContext.Current.CancellationToken))).Review);
    Assert.Equal("Private hidden text", (await Read<GuitarReviewDto>(await author.GetAsync($"{path}/{mine.UserId}", TestContext.Current.CancellationToken))).Review);
    var staff = await Read<GuitarReviewDto>(await moderator.GetAsync($"{path}/{mine.UserId}", TestContext.Current.CancellationToken));
    Assert.True(staff.IsHidden);
    Assert.True(Assert.Single(await Read<GuitarReviewExcerptDto[]>(await moderator.GetAsync(path, TestContext.Current.CancellationToken))).IsHidden);
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/reviews/{guitar}/{mine.UserId}",
      new { isHidden = false, staff.RowVersion }, TestContext.Current.CancellationToken), HttpStatusCode.OK);
    Assert.Equal("Private hidden text", Assert.Single(await Read<GuitarReviewExcerptDto[]>(await Anonymous.GetAsync(path, TestContext.Current.CancellationToken))).Excerpt);
  }

  [Fact]
  public async Task Complete_owner_retraction_allows_a_new_review_under_current_permissions_and_pause_without_retaining_hidden_state()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await SaveReview(author, guitar, "Withdraw this hidden review");
    var original = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/reviews/{guitar}/{original.UserId}",
      new { isHidden = true, original.RowVersion }, TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.SoundProfileVotes.ToListAsync(TestContext.Current.CancellationToken));
      (await db.ModerationSettings.SingleAsync(TestContext.Current.CancellationToken)).ReviewsPaused = true;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine/review", new { review = "A new review" },
      TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await InDatabase(async db =>
    {
      (await db.ModerationSettings.SingleAsync(TestContext.Current.CancellationToken)).ReviewsPaused = false;
      (await db.Users.SingleAsync(u => u.UserName == "Author", TestContext.Current.CancellationToken)).CanReview = false;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine/review", new { review = "A new review" },
      TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await InDatabase(async db =>
    {
      (await db.Users.SingleAsync(u => u.UserName == "Author", TestContext.Current.CancellationToken)).CanReview = true;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await SaveReview(author, guitar, "A new review");
    var published = Assert.Single(await Read<GuitarReviewExcerptDto[]>(await Anonymous.GetAsync(
      $"/api/guitars/{guitar}/reviews", TestContext.Current.CancellationToken)));
    Assert.Equal(original.UserId, published.UserId);
    Assert.Equal("A new review", published.Excerpt);
    await InDatabase(async db => Assert.False((await db.GuitarReviews.SingleAsync(TestContext.Current.CancellationToken)).IsHidden));
  }

  [Fact]
  public async Task Concurrent_first_review_and_vote_saves_retain_both_after_an_explicit_conflict_retry()
  {
    var guitar = await Guitar();
    using var author = await Member();
    Task<HttpResponseMessage> Vote() => author.PatchAsJsonAsync($"{Url(guitar)}/mine/vote",
      new { tone = 5 }, TestContext.Current.CancellationToken);
    Task<HttpResponseMessage> Review() => author.PutAsJsonAsync($"{Url(guitar)}/mine/review",
      new { review = "Concurrent review" }, TestContext.Current.CancellationToken);
    var responses = await Task.WhenAll(Vote(), Review());
    Assert.Contains(responses, r => r.StatusCode == HttpStatusCode.OK);
    Assert.All(responses, r => Assert.Contains(r.StatusCode, new[] { HttpStatusCode.OK, HttpStatusCode.Conflict }));
    if (responses[0].StatusCode == HttpStatusCode.Conflict) await Status(await Vote(), HttpStatusCode.OK);
    if (responses[1].StatusCode == HttpStatusCode.Conflict) await Status(await Review(), HttpStatusCode.OK);
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)5, mine.Tone);
    Assert.Equal("Concurrent review", mine.Review);
    await InDatabase(async db => Assert.Equal(1, await db.SoundProfileVotes.CountAsync(TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Written_reviews_and_votes_save_and_remove_independently()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var other = await Member("OtherContributor");
    const string review = "Clear notes and a comfortable neck.\nA useful guitar for quiet practice.";
    await SaveReview(author, guitar, review);
    var published = Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    Assert.Equal("Author", published.Username);
    Assert.Equal(review, published.Review);
    Assert.All((await Summary(guitar)).Values, value => Assert.Equal(new(0, null, null), value));

    await Save(other, guitar, new { tone = 0 });
    await Save(author, guitar, new { tone = 10 });
    await SaveReview(author, guitar, "A revised impression.");
    Assert.Equal(new(2, 5, 5), (await Summary(guitar))["tone"]);
    await SaveReview(author, guitar, "Updated review.");
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Updated review.", mine.Review);
    Assert.Equal((short)10, mine.Tone);
    Assert.Equal(new(2, 5, 5), (await Summary(guitar))["tone"]);

    await Save(author, guitar, new { sustain = 2 });
    Assert.Equal("Updated review.", (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
    Assert.Equal(new(0, null, null), (await Summary(guitar))["sustain"]);
    var reviewOnly = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Updated review.", reviewOnly.Review);
    Assert.Null(reviewOnly.Sustain);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Null((await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile);
  }

  [Fact]
  public async Task Review_validation_counts_spaces_rejects_empty_or_oversized_replacements_and_allows_short_reviews()
  {
    var guitar = await Guitar();
    using var author = await Member();
    var maximum = "a" + new string(' ', 9998) + "b";
    await SaveReview(author, guitar, maximum);
    foreach (var invalid in new[] { "", " \t\r\n", "\u2003\u00a0", " " + maximum })
    {
      await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine/review", new { review = invalid }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
      Assert.Equal("a b", mine.Review);
    }
    await SaveReview(author, guitar, " x ");
    Assert.Equal("x", (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
    await Save(author, guitar, new { tone = 0 });
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Null((await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
    Assert.Equal(new(1, 0, 0), (await Summary(guitar))["tone"]);
  }

  [Fact]
  public async Task PostgreSQL_enforces_review_length_and_rejects_whitespace_only_review_profiles()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await SaveReview(author, guitar, "Keep this review.");
    foreach (var invalid in new[] { " \t\r\n", new string('x', 10001) })
    {
      await InDatabase(async db =>
      {
        var review = await db.GuitarReviews.SingleAsync(TestContext.Current.CancellationToken);
        review.Review = invalid;
        var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(TestContext.Current.CancellationToken));
        Assert.Equal(invalid.Length > 10000 ? PostgresErrorCodes.StringDataRightTruncation : PostgresErrorCodes.CheckViolation,
          Assert.IsType<PostgresException>(error.InnerException).SqlState);
      });
    }
    Assert.Equal("Keep this review.", (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!.Review);
  }

  [Fact]
  public async Task Vote_exclusion_retains_votes_and_refreshes_aggregates_on_vote_changes_and_full_rebuild()
  {
    var guitar = await Guitar();
    using var first = await Member("First");
    using var second = await Member("Second");
    await Save(first, guitar, new { tone = 2 });
    await SaveReview(first, guitar, "Retained review.");
    await Save(second, guitar, new { tone = 10 });
    var before = (await Summary(guitar))["tone"];
    Assert.Equal(2, before.Count);
    Assert.Equal(6, before.Average);
    Assert.Equal(6, before.Median);
    await InDatabase(async db =>
    {
      (await db.Users.SingleAsync(u => u.UserName == "First", TestContext.Current.CancellationToken)).CountVotes = false;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Save(first, guitar, new { tone = 4 });
    var excluded = (await Summary(guitar))["tone"];
    Assert.Equal(1, excluded.Count);
    Assert.Equal(10, excluded.Average);
    Assert.Equal(10, excluded.Median);
    var own = (await Read<MySoundProfileDto>(await first.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)4, own.Tone);
    Assert.Equal("Retained review.", own.Review);
    await InDatabase(async db =>
    {
      (await db.Users.SingleAsync(u => u.UserName == "First", TestContext.Current.CancellationToken)).CountVotes = true;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    Assert.Equal(new(1, 10, 10), (await Summary(guitar))["tone"]);
    await InDatabase(db => new Backend.Repository.SoundProfileRepository(db).RebuildStatisticsAsync(TestContext.Current.CancellationToken));
    var restored = (await Summary(guitar))["tone"];
    Assert.Equal(2, restored.Count);
    Assert.Equal(7, restored.Average);
    Assert.Equal(7, restored.Median);
  }

  [Fact]
  public async Task Independent_permissions_preserve_the_other_contribution_and_allow_separate_owner_retractions()
  {
    var guitar = await Guitar();
    using var author = await Member();
    await Save(author, guitar, new { tone = 3 });
    await SaveReview(author, guitar, "Original review");
    await InDatabase(async db =>
    {
      (await db.Users.SingleAsync(u => u.UserName == "Author", TestContext.Current.CancellationToken)).CanVote = false;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await SaveReview(author, guitar, "Changed review");
    await Status(await author.PatchAsJsonAsync($"{Url(guitar)}/mine/vote", new { tone = 5, review = "Changed review" },
      TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(u => u.UserName == "Author", TestContext.Current.CancellationToken);
      user.CanVote = true;
      user.CanReview = false;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Save(author, guitar, new { tone = 5 });
    await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine/review", new { review = "Forbidden replacement" },
      TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    var voteOnly = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal((short)5, voteOnly.Tone);
    Assert.Null(voteOnly.Review);
    await InDatabase(async db =>
    {
      (await db.Users.SingleAsync(u => u.UserName == "Author", TestContext.Current.CancellationToken)).CanReview = true;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await SaveReview(author, guitar, "Changed review");
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(u => u.UserName == "Author", TestContext.Current.CancellationToken);
      user.CanVote = false;
      user.CanReview = false;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    var retained = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Equal("Changed review", retained.Review);
    Assert.Null(retained.Tone);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Null((await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile);
  }

  [Fact]
  public async Task Hidden_review_text_stays_hidden_across_owner_edits_until_a_moderator_restores_it()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await Save(author, guitar, new { tone = 4 });
    await SaveReview(author, guitar, "Initial review");
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    var endpoint = $"/api/moderation/reviews/{guitar}/{mine.UserId}";
    await Status(await author.PutAsJsonAsync(endpoint, new { isHidden = true, mine.RowVersion },
      TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.PutAsJsonAsync(endpoint, new { isHidden = true, mine.RowVersion },
      TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Save(author, guitar, new { tone = 6 });
    await SaveReview(author, guitar, "Edited while hidden");
    var publicProfile = Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    Assert.Null(publicProfile.Review);
    Assert.Equal((short)6, publicProfile.Tone);
    Assert.Equal(1, (await Summary(guitar))["tone"].Count);
    var staffProfile = Assert.Single(await Read<SoundProfileVoteDto[]>(await moderator.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    Assert.Equal("Edited while hidden", staffProfile.Review);
    Assert.True(staffProfile.IsHidden);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/vote", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    var hiddenReview = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.True(hiddenReview.IsHidden);
    Assert.Equal("Edited while hidden", hiddenReview.Review);
    staffProfile = Assert.Single(await Read<SoundProfileVoteDto[]>(await moderator.GetAsync(Url(guitar), TestContext.Current.CancellationToken)));
    await Status(await moderator.PutAsJsonAsync(endpoint, new { isHidden = false, staffProfile.RowVersion },
      TestContext.Current.CancellationToken), HttpStatusCode.OK);
    Assert.Equal("Edited while hidden", Assert.Single(await Read<SoundProfileVoteDto[]>(await Anonymous.GetAsync(Url(guitar),
      TestContext.Current.CancellationToken))).Review);
  }

  [Fact]
  public async Task Review_pause_allows_rating_updates_and_text_removal_while_moderators_can_correct()
  {
    var guitar = await Guitar();
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await Save(author, guitar, new { tone = 4 });
    await SaveReview(author, guitar, "Original review");
    await InDatabase(async db =>
    {
      (await db.ModerationSettings.SingleAsync(TestContext.Current.CancellationToken)).ReviewsPaused = true;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Save(author, guitar, new { tone = 5 });
    await Status(await author.PutAsJsonAsync($"{Url(guitar)}/mine/review", new { review = "New text" },
      TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await author.DeleteAsync($"{Url(guitar)}/mine/review", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    await SaveReview(moderator, guitar, "Moderator review");
    var mine = (await Read<MySoundProfileDto>(await author.GetAsync($"{Url(guitar)}/mine", TestContext.Current.CancellationToken))).Profile!;
    Assert.Null(mine.Review);
    Assert.Equal((short)5, mine.Tone);
  }

  [Fact]
  public async Task Fresh_schema_starts_private_and_enabled()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using var db = database.CreateContext();
    db.Users.Add(new User { UserName = "New identity" });
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    var user = await db.Users.SingleAsync(TestContext.Current.CancellationToken);
    Assert.False(user.ShowGuitaristLink);
    Assert.True(user.CountVotes);
    Assert.True(user.CanEdit && user.CanVote && user.CanReview);
    var settings = await db.ModerationSettings.SingleAsync(TestContext.Current.CancellationToken);
    Assert.False(settings.EditingPaused || settings.ReviewsPaused);
  }

  private sealed class ReviewReadCapture : DbCommandInterceptor
  {
    public List<string> Commands { get; } = [];
    public TaskCompletionSource VoteInsertReached { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private readonly TaskCompletionSource releaseVoteInsert = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private volatile bool pauseVoteInsert;
    public void PauseVoteInsert() => pauseVoteInsert = true;
    public void ReleaseVoteInsert() => releaseVoteInsert.TrySetResult();

    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
      DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    {
      lock (Commands) Commands.Add(command.CommandText);
      if (pauseVoteInsert && command.CommandText.Contains("INSERT INTO sound_profile_votes", StringComparison.Ordinal))
      {
        pauseVoteInsert = false;
        VoteInsertReached.TrySetResult();
        await releaseVoteInsert.Task.WaitAsync(ConcurrentWriteTimeout, cancellationToken);
      }
      return result;
    }
  }

  private async Task<int> Guitar(string name = "Sound profile model")
  {
    var guitar = new Guitar { Name = name, GuitarType = GuitarType.Acoustic };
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
    => await Status(await client.PatchAsJsonAsync($"{Url(guitarId)}/mine/vote", input, TestContext.Current.CancellationToken), HttpStatusCode.OK);

  private static async Task SaveReview(HttpClient client, int guitarId, string review)
    => await Status(await client.PutAsJsonAsync($"{Url(guitarId)}/mine/review", new { review }, TestContext.Current.CancellationToken), HttpStatusCode.OK);
}
