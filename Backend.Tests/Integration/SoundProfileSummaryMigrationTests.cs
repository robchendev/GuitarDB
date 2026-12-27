using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Backend.Tests.Integration;

public sealed class SoundProfileSummaryMigrationTests
{
  [Fact]
  public async Task Initial_can_roll_back_and_reapply_with_working_vote_summary_triggers()
  {
    var ct = TestContext.Current.CancellationToken;
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      var guitar = new Guitar { Name = "Before rollback", GuitarType = GuitarType.Acoustic };
      var user = new User { UserName = "Before rollback" };
      context.SoundProfileVotes.Add(new SoundProfileVote { Guitar = guitar, User = user, Tone = 2 });
      await context.SaveChangesAsync(ct);
      var stored = await context.Guitars.AsNoTracking().SingleAsync(ct);
      Assert.Equal((1, 2d, 2d), (stored.SoundProfileToneCount, stored.SoundProfileToneAverage, stored.SoundProfileToneMedian));
      await context.GetService<IMigrator>().MigrateAsync("0", ct);
    }
    await using (var context = database.CreateContext())
    {
      await context.Database.MigrateAsync(ct);
      var guitar = new Guitar { Name = "After rollback", GuitarType = GuitarType.Classical };
      var user = new User { UserName = "After rollback" };
      context.SoundProfileVotes.Add(new SoundProfileVote { Guitar = guitar, User = user, Tone = 8 });
      await context.SaveChangesAsync(ct);
      var stored = await context.Guitars.AsNoTracking().SingleAsync(ct);
      Assert.Equal((1, 8d, 8d), (stored.SoundProfileToneCount, stored.SoundProfileToneAverage, stored.SoundProfileToneMedian));
    }
  }

  [Fact]
  public async Task Statistics_upgrade_and_downgrade_rebuild_existing_votes_without_changing_content()
  {
    var ct = TestContext.Current.CancellationToken;
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using var context = database.CreateContext();
    var guitar = new Guitar { Name = "Migration content", GuitarType = GuitarType.Acoustic };
    var user = new User { UserName = "Migration voter" };
    context.SoundProfileVotes.Add(new SoundProfileVote { Guitar = guitar, User = user, Tone = 8 });
    await context.SaveChangesAsync(ct);
    await context.GetService<IMigrator>().MigrateAsync("20261227114434_Initial", ct);
    var oldMedian = await context.Database.SqlQueryRaw<double>(
      "SELECT tone_median AS \"Value\" FROM public.guitar_sound_profile_summaries").SingleAsync(ct);
    Assert.Equal(8, oldMedian);
    await context.Database.ExecuteSqlRawAsync("UPDATE public.sound_profile_votes SET tone = 6", ct);
    oldMedian = await context.Database.SqlQueryRaw<double>(
      "SELECT tone_median AS \"Value\" FROM public.guitar_sound_profile_summaries").SingleAsync(ct);
    Assert.Equal(6, oldMedian);
    await context.Database.MigrateAsync(ct);
    var stored = await context.Guitars.AsNoTracking().SingleAsync(ct);
    Assert.Equal(guitar.Id, stored.Id);
    Assert.Equal("Migration content", stored.Name);
    Assert.Equal((1, 6d, 6d), (stored.SoundProfileToneCount, stored.SoundProfileToneAverage, stored.SoundProfileToneMedian));
    Assert.Equal(user.Id, (await context.SoundProfileVotes.AsNoTracking().SingleAsync(ct)).UserId);
  }
}
