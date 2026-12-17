using Backend.Data;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class TutorialMigrationTests
{
  private const string Published = "20261216033631_AddTutorials";
  private const string Notation = "20261217063332_InlineTutorialNotation";
  private static CancellationToken Ct => TestContext.Current.CancellationToken;

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Published_visibility_is_guarded_and_visible_rows_survive_upgrade_downgrade_and_redo(bool hidden)
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    await using var context = database.CreateContext();
    var migrator = context.GetService<IMigrator>();
    await migrator.MigrateAsync(Published, Ct);
    await context.Database.ExecuteSqlInterpolatedAsync($"""
      INSERT INTO tutorials (id, name, body, is_locked, is_hidden, created_at)
      VALUES (1, 'Visible tutorial', 'Original  Markdown', false, false, now()),
        (2, 'Guarded tutorial', 'Keep this row', false, {hidden}, now())
      """, Ct);

    if (hidden)
    {
      var error = await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(Notation, Ct));
      Assert.Contains("hidden tutorials exist", error.MessageText);
      Assert.True(await Scalar<bool>(context, "SELECT is_hidden FROM tutorials WHERE id = 2"));
      Assert.Equal(2L, await Scalar<long>(context, "SELECT count(*) FROM tutorials"));
      Assert.DoesNotContain(Notation, await context.Database.GetAppliedMigrationsAsync(Ct));
      Assert.False(await Scalar<bool>(context, "SELECT to_regclass('notation_scores') IS NOT NULL"));
      await context.Database.ExecuteSqlRawAsync("UPDATE tutorials SET is_hidden = false WHERE id = 2", Ct);
    }

    await migrator.MigrateAsync(Notation, Ct);
    Assert.Equal("Original  Markdown", await Scalar<string>(context, "SELECT body FROM tutorials WHERE id = 1"));
    Assert.Equal("Keep this row", await Scalar<string>(context, "SELECT body FROM tutorials WHERE id = 2"));
    Assert.False(await Scalar<bool>(context, """
      SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tutorials' AND column_name = 'is_hidden')
      """));
    Assert.False(await Scalar<bool>(context, "SELECT to_regclass('tutorial_notation_references') IS NOT NULL"));

    await migrator.MigrateAsync(Published, Ct);
    Assert.Equal(2L, await Scalar<long>(context, "SELECT count(*) FROM tutorials WHERE NOT is_hidden"));
    Assert.True(await Scalar<bool>(context, """
      SELECT is_nullable = 'NO' AND column_default IS NULL FROM information_schema.columns
      WHERE table_name = 'tutorials' AND column_name = 'is_hidden'
      """));
    Assert.False(await Scalar<bool>(context, "SELECT to_regclass('notation_scores') IS NOT NULL"));
    Assert.True(await Scalar<bool>(context, """
      SELECT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'tutorial_comments' AND column_name = 'is_hidden')
      """));
    await migrator.MigrateAsync(Notation, Ct);
    Assert.Equal(2L, await Scalar<long>(context, "SELECT count(*) FROM tutorials"));
    Assert.False(context.Database.HasPendingModelChanges());
  }

  [Fact]
  public async Task Concurrent_hide_finishes_before_the_guard_checks_visibility()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    await using var context = database.CreateContext();
    var migrator = context.GetService<IMigrator>();
    await migrator.MigrateAsync(Published, Ct);
    await context.Database.ExecuteSqlRawAsync("""
      INSERT INTO tutorials (id, name, body, is_locked, is_hidden, created_at)
      VALUES (1, 'Concurrent tutorial', 'Keep this row', false, false, now())
      """, Ct);
    await using var writer = new NpgsqlConnection(database.ConnectionString);
    await writer.OpenAsync(Ct);
    await using var transaction = await writer.BeginTransactionAsync(Ct);
    await using var hide = new NpgsqlCommand("UPDATE tutorials SET is_hidden = true WHERE id = 1", writer, transaction);
    await hide.ExecuteNonQueryAsync(Ct);

    var migration = migrator.MigrateAsync(Notation, Ct);
    await using var observer = database.CreateContext();
    const string waiting = """
      SELECT EXISTS (SELECT 1 FROM pg_locks
        WHERE database = (SELECT oid FROM pg_database WHERE datname = current_database())
          AND relation = 'tutorials'::regclass AND mode = 'AccessExclusiveLock' AND NOT granted)
      """;
    var blocked = false;
    for (var attempt = 0; attempt < 100 && !blocked; attempt++)
    {
      blocked = await Scalar<bool>(observer, waiting);
      if (!blocked) await Task.Delay(50, Ct);
    }
    // Release the writer even if the assertion fails, so the migration can settle.
    await transaction.CommitAsync(Ct);
    var error = await Assert.ThrowsAsync<PostgresException>(() => migration);
    Assert.True(blocked, "Migration did not wait for the conflicting tutorial writer.");
    Assert.Contains("hidden tutorials exist", error.MessageText);
    Assert.True(await Scalar<bool>(observer, "SELECT is_hidden FROM tutorials WHERE id = 1"));
    Assert.Equal("Keep this row", await Scalar<string>(observer, "SELECT body FROM tutorials WHERE id = 1"));
  }

  [Fact]
  public async Task Expanded_body_columns_preserve_long_markdown_and_downgrade_refuses_truncation()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using var context = database.CreateContext();
    var body = new string('a', 120_000);
    await context.Database.ExecuteSqlInterpolatedAsync($"""
      INSERT INTO tutorials (id, name, body, is_locked, created_at)
      VALUES (1, 'Long body', {body}, false, now());
      INSERT INTO revision_metadatas (id, status, comment, created_at) VALUES (1, 1, 'Draft', now());
      INSERT INTO tutorial_revisions (id, name, body) VALUES (1, 'Long body draft', {body});
      """, Ct);
    var migrator = context.GetService<IMigrator>();
    var error = await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(Published, Ct));
    Assert.Contains("longer bodies exist", error.MessageText);
    Assert.Equal(body, await Scalar<string>(context, "SELECT body FROM tutorials"));
    Assert.Equal(body, await Scalar<string>(context, "SELECT body FROM tutorial_revisions"));
    Assert.Contains(Notation, await context.Database.GetAppliedMigrationsAsync(Ct));
    await context.Database.ExecuteSqlRawAsync("""
      UPDATE tutorials SET body = 'Exact  body';
      UPDATE tutorial_revisions SET body = 'Exact  draft';
      """, Ct);
    await migrator.MigrateAsync(Published, Ct);
    Assert.Equal("Exact  body", await Scalar<string>(context, "SELECT body FROM tutorials"));
    Assert.Equal("Exact  draft", await Scalar<string>(context, "SELECT body FROM tutorial_revisions"));
    await migrator.MigrateAsync(Notation, Ct);
    Assert.False(context.Database.HasPendingModelChanges());
  }

  [Fact]
  public async Task Fresh_schema_preserves_inline_snapshots_and_shared_revision_foreign_keys()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using var context = database.CreateContext();
    await context.Database.ExecuteSqlRawAsync("""
      INSERT INTO tutorials (id, name, body, is_locked, created_at)
        VALUES (1, 'Published tutorial', 'Exact  body', false, now());
      INSERT INTO revision_metadatas (id, status, comment, created_at) VALUES (1, 1, 'Draft', now());
      INSERT INTO tutorial_revisions (id, name, body, tutorial_id)
        VALUES (1, 'Draft', E'```tab\n---\n0.6.4\n```', 1);
      """, Ct);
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
    Assert.Equal("```tab\n---\n0.6.4\n```", await Scalar<string>(context, "SELECT body FROM tutorial_revisions"));
    Assert.Equal(1L, await Scalar<long>(context, "SELECT count(*) FROM revision_metadatas"));
    await context.Database.ExecuteSqlRawAsync("DELETE FROM revision_metadatas WHERE id = 1", Ct);
    Assert.Equal(0L, await Scalar<long>(context, "SELECT count(*) FROM tutorial_revisions"));
    Assert.False(await Scalar<bool>(context, "SELECT to_regclass('notation_scores') IS NOT NULL"));
    Assert.False(await Scalar<bool>(context, "SELECT to_regclass('tutorial_notation_references') IS NOT NULL"));
  }

  private static async Task<T> Scalar<T>(DataContext context, string sql)
  {
    await context.Database.OpenConnectionAsync(Ct);
    await using var command = context.Database.GetDbConnection().CreateCommand();
    command.CommandText = sql;
    return (T)(await command.ExecuteScalarAsync(Ct))!;
  }
}
