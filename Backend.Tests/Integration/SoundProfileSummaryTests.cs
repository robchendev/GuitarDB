using System.Data;
using System.Diagnostics;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class SoundProfileSummaryTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static readonly TimeSpan ConcurrentTimeout = TimeSpan.FromSeconds(20);

  private async Task<(Guitar Guitar, User First, User Second)> Fixture()
  {
    var guitar = new Guitar { Name = "Summary fixture", GuitarType = GuitarType.Acoustic };
    var first = new User { UserName = "Summary first" };
    var second = new User { UserName = "Summary second" };
    await InDatabase(async db =>
    {
      db.AddRange(guitar, first, second);
      await db.SaveChangesAsync(Ct);
    });
    return (guitar, first, second);
  }

  private async Task<NpgsqlConnection> Open()
  {
    var connection = new NpgsqlConnection(Database.ConnectionString);
    await connection.OpenAsync(Ct);
    return connection;
  }

  private static async Task Insert(NpgsqlConnection connection, NpgsqlTransaction transaction, int guitar, int user, short tone)
  {
    await using var command = new NpgsqlCommand(
      "INSERT INTO public.sound_profile_votes(guitar_id,user_id,updated_at,tone) VALUES(@guitar,@user,now(),@tone)", connection, transaction);
    command.Parameters.AddWithValue("guitar", guitar);
    command.Parameters.AddWithValue("user", user);
    command.Parameters.AddWithValue("tone", tone);
    await command.ExecuteNonQueryAsync(Ct);
  }

  private async Task WaitForLock(int backend)
  {
    await using var monitor = await Open();
    var watch = Stopwatch.StartNew();
    while (watch.Elapsed < ConcurrentTimeout)
    {
      await using var command = new NpgsqlCommand("SELECT wait_event_type FROM pg_stat_activity WHERE pid=@backend", monitor);
      command.Parameters.AddWithValue("backend", backend);
      if (await command.ExecuteScalarAsync(Ct) is "Lock") return;
      await Task.Delay(TimeSpan.FromMilliseconds(20), Ct);
    }
    throw new TimeoutException("The expected database lock wait was not reached.");
  }

  private async Task<SoundProfileTraitDto> Tone(int guitar)
    => (await Read<Dictionary<string, SoundProfileTraitDto>>(await Anonymous.GetAsync($"/api/guitars/{guitar}/sound-profiles/summary", Ct)))["tone"];

  [Fact]
  public async Task Concurrent_first_votes_refresh_after_the_waiting_writer_observes_the_committed_vote()
  {
    var fixture = await Fixture();
    Assert.Equal(new(0, null, null), await Tone(fixture.Guitar.Id));
    await using var first = await Open();
    await using var second = await Open();
    await using var firstTransaction = await first.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await using var secondTransaction = await second.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await Insert(first, firstTransaction, fixture.Guitar.Id, fixture.First.Id, 0);
    var waiting = Insert(second, secondTransaction, fixture.Guitar.Id, fixture.Second.Id, 10);
    await WaitForLock(second.ProcessID);
    await firstTransaction.CommitAsync(Ct);
    await waiting.WaitAsync(ConcurrentTimeout, Ct);
    await secondTransaction.CommitAsync(Ct);
    Assert.Equal(new(2, 5, 5), await Tone(fixture.Guitar.Id));
    var encoded = CompactFilters.Encode(new
    {
      @operator = "and",
      items = new[] {
      new { field = "soundProfile", value = new { @operator = "and", traits = new[] { new { trait = "tone", lower = 5, upper = 5 } } } }
    }
    });
    var results = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/guitars?filters={encoded}", Ct));
    Assert.Equal(fixture.Guitar.Id, Assert.Single(results).GetProperty("id").GetInt32());
  }

  [Fact]
  public async Task Full_rebuild_waits_for_a_vote_and_uses_a_snapshot_after_that_vote_commits()
  {
    var fixture = await Fixture();
    await using var writer = await Open();
    await using var transaction = await writer.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await Insert(writer, transaction, fixture.Guitar.Id, fixture.First.Id, 0);
    await using var rebuild = Database.CreateContext();
    await rebuild.Database.OpenConnectionAsync(Ct);
    var connection = Assert.IsType<NpgsqlConnection>(rebuild.Database.GetDbConnection());
    var waiting = new SoundProfileRepository(rebuild).RebuildStatisticsAsync(Ct);
    await WaitForLock(connection.ProcessID);
    await transaction.CommitAsync(Ct);
    await waiting.WaitAsync(ConcurrentTimeout, Ct);
    Assert.Equal(new(1, 0, 0), await Tone(fixture.Guitar.Id));
  }

  [Fact]
  public async Task Serializable_writer_rolls_back_instead_of_overwriting_newer_guitar_statistics()
  {
    var fixture = await Fixture();
    await using var repair = await Open();
    await using var writer = await Open();
    await using var repairTransaction = await repair.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await using var writerTransaction = await writer.BeginTransactionAsync(IsolationLevel.Serializable, Ct);
    await using (var snapshot = new NpgsqlCommand("SELECT count(*) FROM sound_profile_votes", writer, writerTransaction))
      await snapshot.ExecuteScalarAsync(Ct);
    await Insert(repair, repairTransaction, fixture.Guitar.Id, fixture.First.Id, 0);
    var waiting = Insert(writer, writerTransaction, fixture.Guitar.Id, fixture.Second.Id, 10);
    await WaitForLock(writer.ProcessID);
    await repairTransaction.CommitAsync(Ct);
    var conflict = await Assert.ThrowsAsync<PostgresException>(() => waiting);
    Assert.Equal(PostgresErrorCodes.SerializationFailure, conflict.SqlState);
    await writerTransaction.RollbackAsync(Ct);
    Assert.Equal(new(1, 0, 0), await Tone(fixture.Guitar.Id));
  }

  [Fact]
  public async Task Multirow_updates_and_last_vote_deletion_refresh_public_scalar_statistics()
  {
    var fixture = await Fixture();
    var other = new Guitar { Name = "Other summary fixture", GuitarType = GuitarType.Classical };
    await InDatabase(async db =>
    {
      db.Guitars.Add(other);
      await db.SaveChangesAsync(Ct);
      db.SoundProfileVotes.AddRange(
        new SoundProfileVote { GuitarId = fixture.Guitar.Id, UserId = fixture.First.Id, Tone = 0 },
        new SoundProfileVote { GuitarId = fixture.Guitar.Id, UserId = fixture.Second.Id, Tone = 10 },
        new SoundProfileVote { GuitarId = other.Id, UserId = fixture.First.Id, Tone = 3 });
      await db.SaveChangesAsync(Ct);
      await db.SoundProfileVotes.ExecuteUpdateAsync(setters => setters.SetProperty(vote => vote.Tone, (short?)8), Ct);
    });
    Assert.Equal(new(2, 8, 8), await Tone(fixture.Guitar.Id));
    Assert.Equal(new(1, 8, 8), await Tone(other.Id));
    await InDatabase(db => db.SoundProfileVotes.ExecuteDeleteAsync(Ct));
    Assert.Equal(new(0, null, null), await Tone(fixture.Guitar.Id));
    Assert.Equal(new(0, null, null), await Tone(other.Id));
  }

  [Fact]
  public async Task Qualified_vote_imports_refresh_statistics_with_an_empty_search_path()
  {
    var fixture = await Fixture();
    await using var connection = await Open();
    await using var transaction = await connection.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await using (var searchPath = new NpgsqlCommand("SET LOCAL search_path=''", connection, transaction))
      await searchPath.ExecuteNonQueryAsync(Ct);
    await Insert(connection, transaction, fixture.Guitar.Id, fixture.First.Id, 8);
    await transaction.CommitAsync(Ct);
    Assert.Equal(new(1, 8, 8), await Tone(fixture.Guitar.Id));
  }

  [Fact]
  public async Task Opposite_multi_statement_lock_order_rolls_back_the_deadlock_victim_without_stale_summaries()
  {
    var fixture = await Fixture();
    var other = new Guitar { Name = "Other locked guitar", GuitarType = GuitarType.Acoustic };
    await InDatabase(async db => { db.Guitars.Add(other); await db.SaveChangesAsync(Ct); });
    await using var first = await Open();
    await using var second = await Open();
    await using var firstTransaction = await first.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await using var secondTransaction = await second.BeginTransactionAsync(IsolationLevel.ReadCommitted, Ct);
    await Insert(first, firstTransaction, other.Id, fixture.First.Id, 0);
    await Insert(second, secondTransaction, fixture.Guitar.Id, fixture.Second.Id, 10);
    var firstWaiting = Insert(first, firstTransaction, fixture.Guitar.Id, fixture.First.Id, 4);
    await WaitForLock(first.ProcessID);
    var secondWaiting = Insert(second, secondTransaction, other.Id, fixture.Second.Id, 6);
    var results = await Task.WhenAll(Outcome(firstWaiting), Outcome(secondWaiting));
    Assert.Single(results, survived => survived);
    if (results[0]) await firstTransaction.CommitAsync(Ct);
    else await firstTransaction.RollbackAsync(Ct);
    if (results[1]) await secondTransaction.CommitAsync(Ct);
    else await secondTransaction.RollbackAsync(Ct);
    foreach (var guitar in new[] { fixture.Guitar.Id, other.Id })
    {
      short score = 0;
      await InDatabase(async db => score = (await db.SoundProfileVotes.SingleAsync(vote => vote.GuitarId == guitar, Ct)).Tone!.Value);
      Assert.Equal(new(1, score, score), await Tone(guitar));
    }

    static async Task<bool> Outcome(Task write)
    {
      try { await write.WaitAsync(ConcurrentTimeout, Ct); return true; }
      catch (PostgresException exception) when (exception.SqlState == PostgresErrorCodes.DeadlockDetected) { return false; }
    }
  }

  [Fact]
  public async Task Account_and_guitar_cascades_refresh_or_remove_the_affected_summary()
  {
    var fixture = await Fixture();
    await InDatabase(async db =>
    {
      db.SoundProfileVotes.AddRange(
        new SoundProfileVote { GuitarId = fixture.Guitar.Id, UserId = fixture.First.Id, Tone = 0 },
        new SoundProfileVote { GuitarId = fixture.Guitar.Id, UserId = fixture.Second.Id, Tone = 10 });
      await db.SaveChangesAsync(Ct);
      await db.Users.Where(user => user.Id == fixture.First.Id).ExecuteDeleteAsync(Ct);
    });
    Assert.Equal(new(1, 10, 10), await Tone(fixture.Guitar.Id));
    await InDatabase(async db =>
    {
      await db.Guitars.ExecuteDeleteAsync(Ct);
      Assert.Empty(await db.SoundProfileVotes.ToArrayAsync(Ct));
    });
    await Status(await Anonymous.GetAsync($"/api/guitars/{fixture.Guitar.Id}/sound-profiles/summary", Ct), HttpStatusCode.NotFound);
  }

  [Fact]
  public async Task Unchanged_vote_and_rebuild_preserve_lock_forms_but_changed_statistics_require_reloading()
  {
    var fixture = await Fixture();
    using var moderator = await Member("StatisticsModerator", "Admin");
    await InDatabase(async db =>
    {
      db.SoundProfileVotes.Add(new SoundProfileVote { GuitarId = fixture.Guitar.Id, UserId = fixture.First.Id, Tone = 2 });
      await db.SaveChangesAsync(Ct);
    });
    var route = $"/api/moderation/entities/Guitar/{fixture.Guitar.Id}";
    var original = await Read<EntityLockDto>(await moderator.GetAsync(route, Ct));
    await InDatabase(async db =>
    {
      await db.SoundProfileVotes.ExecuteUpdateAsync(setters => setters.SetProperty(vote => vote.Tone, (short?)2), Ct);
      await new SoundProfileRepository(db).RebuildStatisticsAsync(Ct);
    });
    Assert.Equal(original.RowVersion, (await Read<EntityLockDto>(await moderator.GetAsync(route, Ct))).RowVersion);
    await InDatabase(db => db.SoundProfileVotes.ExecuteUpdateAsync(setters => setters.SetProperty(vote => vote.Tone, (short?)8), Ct));
    await Status(await moderator.PutAsJsonAsync(route, original with { IsLocked = true }, Ct), HttpStatusCode.Conflict);
    var current = await Read<EntityLockDto>(await moderator.GetAsync(route, Ct));
    await Status(await moderator.PutAsJsonAsync(route, current with { IsLocked = true }, Ct), HttpStatusCode.OK);
    Assert.True((await Read<EntityLockDto>(await moderator.GetAsync(route, Ct))).IsLocked);
  }

  [Fact]
  public async Task Entity_inserts_and_detached_updates_cannot_overwrite_database_owned_statistics()
  {
    var fixture = await Fixture();
    var guitar = new Guitar
    {
      Name = "Database owned statistics",
      GuitarType = GuitarType.Acoustic,
      SoundProfileVoteCount = 99,
      SoundProfileToneCount = 99,
      SoundProfileToneAverage = 9,
      SoundProfileToneMedian = 9
    };
    await InDatabase(async db => { db.Guitars.Add(guitar); await db.SaveChangesAsync(Ct); });
    Assert.Equal(new(0, null, null), await Tone(guitar.Id));
    await InDatabase(async db =>
    {
      db.SoundProfileVotes.Add(new SoundProfileVote { GuitarId = guitar.Id, UserId = fixture.First.Id, Tone = 4 });
      await db.SaveChangesAsync(Ct);
    });
    await InDatabase(async db =>
    {
      var current = await db.Guitars.AsNoTracking().SingleAsync(entity => entity.Id == guitar.Id, Ct);
      current.Name = "Updated content";
      current.SoundProfileVoteCount = 99;
      current.SoundProfileToneCount = 99;
      current.SoundProfileToneAverage = 9;
      current.SoundProfileToneMedian = 9;
      db.Guitars.Update(current);
      await db.SaveChangesAsync(Ct);
    });
    Assert.Equal(new(1, 4, 4), await Tone(guitar.Id));
    await InDatabase(async db =>
    {
      var current = await db.Guitars.SingleAsync(entity => entity.Id == guitar.Id, Ct);
      Assert.Equal("Updated content", current.Name);
      Assert.Equal(1, current.SoundProfileVoteCount);
    });
  }

  [Fact]
  public async Task Revision_publication_updates_content_without_replacing_vote_statistics()
  {
    using var author = await Member("StatisticsAuthor", "Admin");
    var initial = await Submit(author, "guitars", new
    {
      name = "Revision statistics",
      guitarType = GuitarType.Acoustic,
      comment = "Create acoustic"
    });
    var guitarId = initial.GetProperty("guitarId").GetInt32();
    await InDatabase(async db =>
    {
      db.SoundProfileVotes.Add(new SoundProfileVote
      {
        GuitarId = guitarId,
        Tone = 4,
        User = new User { UserName = "Revision voter" }
      });
      await db.SaveChangesAsync(Ct);
    });
    var revision = await Submit(author, "guitars", new
    {
      name = "Published statistics",
      guitarType = GuitarType.Acoustic,
      comment = "Update acoustic",
      baseRevisionId = initial.GetProperty("id").GetInt32()
    }, guitarId);
    var published = await ReadEntity(author, "guitars", revision, guitarId);
    Assert.Equal("Published statistics", published.GetProperty("name").GetString());
    Assert.Equal(new(1, 4, 4), await Tone(guitarId));
  }
}
