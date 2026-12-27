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
      var summary = await context.GuitarSoundProfileSummaries.SingleAsync(ct);
      Assert.Equal((1, 2d, 2d), (summary.ToneCount, summary.ToneAverage, summary.ToneMedian));
      await context.GetService<IMigrator>().MigrateAsync("0", ct);
    }
    await using (var context = database.CreateContext())
    {
      await context.Database.MigrateAsync(ct);
      var guitar = new Guitar { Name = "After rollback", GuitarType = GuitarType.Classical };
      var user = new User { UserName = "After rollback" };
      context.SoundProfileVotes.Add(new SoundProfileVote { Guitar = guitar, User = user, Tone = 8 });
      await context.SaveChangesAsync(ct);
      var summary = await context.GuitarSoundProfileSummaries.SingleAsync(ct);
      Assert.Equal((1, 8d, 8d), (summary.ToneCount, summary.ToneAverage, summary.ToneMedian));
    }
  }
}
