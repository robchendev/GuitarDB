using Backend.Common;
using Backend.Data;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Backend.Tests.Integration;

public sealed class TutorialMigrationTests
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;

  [Fact]
  public async Task Fresh_schema_preserves_gzip_snapshots_and_shared_revision_foreign_keys()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using var context = database.CreateContext();
    var migrator = context.GetService<IMigrator>();
    await migrator.MigrateAsync("20261216033631_AddTutorials", Ct);
    await context.Database.MigrateAsync(Ct);
    Assert.False(context.Database.HasPendingModelChanges());
    const string source = "\uFEFFExact  body.\r\n\r\n```tab\n---\n0.6.4\n```\n";
    var body = GzipText.Compress(source);
    await context.Database.ExecuteSqlInterpolatedAsync($"""
      INSERT INTO tutorials (id, name, body, is_locked, created_at)
        VALUES (1, 'Published tutorial', {body}, false, now());
      INSERT INTO revision_metadatas (id, status, comment, created_at) VALUES (1, 1, 'Draft', now());
      INSERT INTO tutorial_revisions (id, name, body, tutorial_id)
        VALUES (1, 'Draft', {body}, 1);
      """, Ct);
    Assert.True(await Scalar<bool>(context, """
      SELECT pg_typeof(body)::text = 'bytea' AND get_byte(body, 0) = 31 AND get_byte(body, 1) = 139
      FROM tutorials
      """));
    Assert.Equal(source, GzipText.Decompress(await context.Tutorials.Select(tutorial => tutorial.Body).SingleAsync(Ct)));
    var author = new User { UserName = "Tutorial author" };
    context.Users.Add(author);
    await context.SaveChangesAsync(Ct);
    await context.Database.ExecuteSqlInterpolatedAsync($"""
      UPDATE tutorials SET created_by_id = {author.Id} WHERE id = 1
      """, Ct);
    context.Users.Remove(author);
    await context.SaveChangesAsync(Ct);
    Assert.True(await Scalar<bool>(context, "SELECT created_by_id IS NULL FROM tutorials"));
    await context.Database.ExecuteSqlRawAsync("DELETE FROM tutorials WHERE id = 1", Ct);
    Assert.True(await Scalar<bool>(context, "SELECT tutorial_id IS NULL FROM tutorial_revisions"));
    Assert.Equal(source, GzipText.Decompress(await context.TutorialRevisions.Select(revision => revision.Body).SingleAsync(Ct)));
    Assert.Equal(1L, await Scalar<long>(context, "SELECT count(*) FROM revision_metadatas"));
    await context.Database.ExecuteSqlRawAsync("DELETE FROM revision_metadatas WHERE id = 1", Ct);
    Assert.Equal(0L, await Scalar<long>(context, "SELECT count(*) FROM tutorial_revisions"));
  }

  private static async Task<T> Scalar<T>(DataContext context, string sql)
  {
    await context.Database.OpenConnectionAsync(Ct);
    await using var command = context.Database.GetDbConnection().CreateCommand();
    command.CommandText = sql;
    return (T)(await command.ExecuteScalarAsync(Ct))!;
  }
}
