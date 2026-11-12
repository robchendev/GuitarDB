using Backend.Data;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class TestDatabase : IAsyncDisposable
{
  private readonly string maintenance;
  private readonly string name = $"guitardb_test_{Guid.NewGuid():N}";
  private bool creationAttempted;
  public string ConnectionString { get; }

  public TestDatabase()
  {
    maintenance = Environment.GetEnvironmentVariable("GUITARDB_TEST_POSTGRES")
      ?? throw new InvalidOperationException(
        "Set GUITARDB_TEST_POSTGRES to an isolated PostgreSQL 15+ maintenance connection (Database=postgres, with CREATE DATABASE permission). Tests create and drop their own guitardb_test_* databases; never use the application database.");
    var connection = new NpgsqlConnectionStringBuilder(maintenance);
    if (connection.Database != "postgres")
      throw new InvalidOperationException("GUITARDB_TEST_POSTGRES must use the postgres maintenance database, not an application database.");
    connection.Database = name;
    ConnectionString = connection.ConnectionString;
  }

  public DataContext CreateContext() => new(new DbContextOptionsBuilder<DataContext>()
    .UseNpgsql(ConnectionString).UseSnakeCaseNamingConvention().Options);

  public async Task CreateAsync(bool migrate = true)
  {
    await using var connection = new NpgsqlConnection(maintenance);
    await connection.OpenAsync();
    if (connection.PostgreSqlVersion.Major < 15)
      throw new InvalidOperationException("Integration tests require PostgreSQL 15+ for NULLS NOT DISTINCT catalog identities.");
    await using var command = new NpgsqlCommand($"CREATE DATABASE \"{name}\"", connection);
    creationAttempted = true;
    await command.ExecuteNonQueryAsync();
    if (migrate)
    {
      await using var context = CreateContext();
      await context.Database.MigrateAsync();
      context.Roles.AddRange(
        new Role { Name = "Admin", NormalizedName = "ADMIN" },
        new Role { Name = "Moderator", NormalizedName = "MODERATOR" });
      await context.SaveChangesAsync();
    }
  }

  public async ValueTask DisposeAsync()
  {
    if (!creationAttempted) return;
    using var pooled = new NpgsqlConnection(ConnectionString);
    NpgsqlConnection.ClearPool(pooled);
    await using var connection = new NpgsqlConnection(maintenance);
    await connection.OpenAsync();
    await using var command = new NpgsqlCommand($"DROP DATABASE IF EXISTS \"{name}\" WITH (FORCE)", connection);
    await command.ExecuteNonQueryAsync();
    creationAttempted = false;
  }
}
