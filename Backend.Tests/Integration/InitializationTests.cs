using System.Diagnostics;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Data;
using Backend.Entities;
using Backend.Extensions;
using Backend.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class InitializationTests
{
  private static async Task AssertEmptySchema(TestDatabase database)
  {
    await using var connection = new NpgsqlConnection(database.ConnectionString);
    await connection.OpenAsync(TestContext.Current.CancellationToken);
    await using var command = new NpgsqlCommand("SELECT count(*) FROM information_schema.tables WHERE table_schema='public'", connection);
    Assert.Equal(0L, await command.ExecuteScalarAsync(TestContext.Current.CancellationToken));
  }

  [Fact]
  public async Task Failed_host_initialization_can_be_disposed_without_masking_the_failure_or_leaking_its_database()
  {
    var fixture = new FailingApiTest();
    var name = new NpgsqlConnectionStringBuilder(fixture.ConnectionString).Database;
    try
    {
      var error = await Assert.ThrowsAsync<InvalidOperationException>(async () => await fixture.InitializeAsync());
      Assert.Equal("Injected test host failure.", error.Message);
    }
    finally
    {
      await fixture.DisposeAsync();
    }
    await using var connection = new NpgsqlConnection(Environment.GetEnvironmentVariable("GUITARDB_TEST_POSTGRES"));
    await connection.OpenAsync(TestContext.Current.CancellationToken);
    await using var command = new NpgsqlCommand("SELECT EXISTS (SELECT 1 FROM pg_database WHERE datname = @name)", connection);
    command.Parameters.AddWithValue("name", name!);
    Assert.Equal(false, await command.ExecuteScalarAsync(TestContext.Current.CancellationToken));
  }

  private sealed class FailingApiTest : ApiTest
  {
    public string ConnectionString => Database.ConnectionString;
    protected override void ConfigureServices(IServiceCollection services)
      => throw new InvalidOperationException("Injected test host failure.");
  }

  private static IHost Host(TestDatabase database, string environment = "Production", string? seedPassword = null)
  {
    var builder = Microsoft.Extensions.Hosting.Host.CreateApplicationBuilder(new HostApplicationBuilderSettings
    {
      DisableDefaults = true,
      EnvironmentName = environment
    });
    builder.Configuration.AddInMemoryCollection(new Dictionary<string, string?>
    {
      ["ConnectionStrings:DefaultConnection"] = database.ConnectionString,
      ["TokenKey"] = ApiFactory.SigningKey,
      ["DevelopmentSeedPassword"] = seedPassword
    });
    builder.Logging.ClearProviders();
    builder.Services.AddApplicationServices(builder.Configuration);
    builder.Services.AddIdentityServices(builder.Configuration);
    return builder.Build();
  }

  [Fact]
  public async Task Ordinary_startup_refuses_empty_schema_without_migrating_or_seeding()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    await using var factory = new ApiFactory(database.ConnectionString);
    var error = Assert.Throws<InvalidOperationException>(() => factory.CreateClient());
    Assert.Contains("migrations are pending", error.Message);
    await AssertEmptySchema(database);
  }

  [Fact]
  public async Task Explicit_command_line_initialization_exits_and_repeats_safely_instead_of_starting_the_server()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    async Task<(int ExitCode, string Error)> Run(params string[] args)
    {
      var start = new ProcessStartInfo("dotnet")
      {
        WorkingDirectory = AppContext.BaseDirectory,
        RedirectStandardOutput = true,
        RedirectStandardError = true,
        UseShellExecute = false
      };
      start.ArgumentList.Add(typeof(Guitar).Assembly.Location);
      foreach (var arg in args) start.ArgumentList.Add(arg);
      start.Environment["ConnectionStrings__DefaultConnection"] = database.ConnectionString;
      start.Environment["TokenKey"] = ApiFactory.SigningKey;
      start.Environment["DOTNET_ENVIRONMENT"] = "Production";
      start.Environment["ASPNETCORE_ENVIRONMENT"] = "Production";
      start.Environment["SeedDevelopmentData"] = "false";
      using var process = Process.Start(start) ?? throw new InvalidOperationException("Could not launch initialization process.");
      var stdout = process.StandardOutput.ReadToEndAsync(cancellationToken: TestContext.Current.CancellationToken);
      var stderr = process.StandardError.ReadToEndAsync(cancellationToken: TestContext.Current.CancellationToken);
      try
      {
        await process.WaitForExitAsync(TestContext.Current.CancellationToken).WaitAsync(TimeSpan.FromSeconds(30), cancellationToken: TestContext.Current.CancellationToken);
      }
      finally
      {
        if (!process.HasExited) process.Kill(entireProcessTree: true);
      }
      return (process.ExitCode, await stderr + await stdout);
    }

    foreach (var _ in Enumerable.Range(0, 2))
    {
      var initialized = await Run("--InitializeDatabase=true");
      Assert.True(initialized.ExitCode == 0, initialized.Error);
    }
    await using var context = database.CreateContext();
    Assert.Empty(await context.Database.GetPendingMigrationsAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(2, await context.Roles.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await context.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    var invalid = await Run("--SeedDevelopmentData=true", "--InitializeDatabase=false");
    Assert.NotEqual(0, invalid.ExitCode);
    Assert.Contains("SeedDevelopmentData requires InitializeDatabase", invalid.Error);
  }

  [Fact]
  public async Task Missing_roles_are_refused_without_writes_and_explicit_initialization_repairs_them_with_existing_users()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      context.Users.Add(new User { UserName = "Existing", NormalizedUserName = "EXISTING" });
      await context.Roles.ExecuteDeleteAsync(cancellationToken: TestContext.Current.CancellationToken);
      await context.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    }
    using var host = Host(database);
    var error = await Assert.ThrowsAsync<InvalidOperationException>(() => host.RequireInitializedDatabaseAsync());
    Assert.Contains("roles are missing", error.Message);
    await using (var before = database.CreateContext()) Assert.Empty(await before.Roles.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    await host.InitializeDatabaseAsync(seedDevelopmentData: false);
    await host.InitializeDatabaseAsync(seedDevelopmentData: false);
    await host.RequireInitializedDatabaseAsync();
    await using var after = database.CreateContext();
    Assert.Equal(new[] { "Admin", "Moderator" }, await after.Roles.OrderBy(r => r.Name).Select(r => r.Name).ToArrayAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal("Existing", (await after.Users.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).UserName);
    Assert.Empty(await after.RevisionMetadatas.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
  }

  [Fact]
  public async Task Explicit_initialization_migrates_an_empty_database_without_creating_sample_accounts()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    using var host = Host(database);
    await host.InitializeDatabaseAsync(seedDevelopmentData: false);
    await host.RequireInitializedDatabaseAsync();
    await using var context = database.CreateContext();
    Assert.Empty(await context.Database.GetPendingMigrationsAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(2, await context.Roles.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await context.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await context.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
  }

  [Fact]
  public async Task Production_seed_refusal_happens_before_any_schema_writes()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    using var host = Host(database);
    var error = await Assert.ThrowsAsync<InvalidOperationException>(() => host.InitializeDatabaseAsync(seedDevelopmentData: true));
    Assert.Contains("only be seeded in Development", error.Message);
    await AssertEmptySchema(database);
  }

  [Fact]
  public async Task Development_seed_creates_usable_accounts_roles_and_consistent_catalog_snapshots()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    using var host = Host(database, "Development", "Disposable-seed-password-42");
    await host.InitializeDatabaseAsync(seedDevelopmentData: true);
    await host.RequireInitializedDatabaseAsync();
    using var scope = host.Services.CreateScope();
    var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
    var admin = await users.FindByNameAsync("admin");
    Assert.NotNull(admin);
    Assert.True(await users.CheckPasswordAsync(admin, "Disposable-seed-password-42"));
    Assert.Equal(new[] { "Admin", "Moderator" }, (await users.GetRolesAsync(admin)).Order());
    await using var context = database.CreateContext();
    Assert.True(await context.Users.AnyAsync(user => user.Id != admin.Id, cancellationToken: TestContext.Current.CancellationToken));
    var guitar = await context.Guitars.Include(g => g.Brand).ThenInclude(b => b!.Country)
      .Include(g => g.Luthier).FirstAsync(g => g.BrandId != null && g.LuthierId != null, cancellationToken: TestContext.Current.CancellationToken);
    Assert.NotNull(guitar.Brand);
    Assert.NotNull(guitar.Brand.Country);
    Assert.NotNull(guitar.Luthier);
    await using var catalog = new ApiFactory(database.ConnectionString);
    using var client = catalog.CreateClient();
    var countries = await client.GetFromJsonAsync<JsonElement[]>("/api/countries", cancellationToken: TestContext.Current.CancellationToken);
    Assert.NotNull(countries);
    Assert.Equal(249, countries.Length);
    Assert.Equal(249, countries.Select(country => country.GetProperty("id").GetString()).Distinct().Count());
    Assert.Contains(countries, country => country.GetProperty("id").GetString() == "jp" && country.GetProperty("name").GetString() == "Japan");
    Assert.Contains(countries, country => country.GetProperty("id").GetString() == "us" && country.GetProperty("name").GetString() == "United States of America");
    var snapshot = await context.GuitarRevisions.Include(r => r.RevisionMetadata)
      .Where(r => r.GuitarId == guitar.Id && r.RevisionMetadata.Status == RevisionStatus.Committed)
      .OrderByDescending(r => r.RevisionMetadata.Version).FirstAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.Equal(guitar.Name, snapshot.Name);
    Assert.Equal(guitar.Description, snapshot.Description);
    Assert.Equal(guitar.BrandId, snapshot.BrandId);
    Assert.Equal(guitar.LuthierId, snapshot.LuthierId);
    var metadata = await context.RevisionMetadatas.Include(m => m.GuitarRevision)
      .Include(m => m.BrandRevision).Include(m => m.LuthierRevision).ToListAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.NotEmpty(metadata);
    Assert.All(metadata, row =>
      Assert.Single(new object?[] { row.GuitarRevision, row.BrandRevision, row.LuthierRevision }.OfType<object>()));
  }

  [Fact]
  public async Task Development_seed_refuses_populated_database_and_rolls_back_role_initialization()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      await context.Roles.ExecuteDeleteAsync(cancellationToken: TestContext.Current.CancellationToken);
      context.Guitars.Add(new Guitar { Name = "Existing catalog data" });
      await context.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    }
    using var host = Host(database, "Development", "Valid-test-password-42");
    var error = await Assert.ThrowsAsync<InvalidOperationException>(() => host.InitializeDatabaseAsync(seedDevelopmentData: true));
    Assert.Contains("requires an empty", error.Message);
    await using var after = database.CreateContext();
    Assert.Equal("Existing catalog data", (await after.Guitars.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Name);
    Assert.Empty(await after.Roles.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await after.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
  }

  [Theory]
  [InlineData(null)]
  [InlineData("weak")]
  public async Task Missing_or_invalid_seed_credentials_fail_visibly_without_partial_users_or_roles(string? password)
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext()) await context.Roles.ExecuteDeleteAsync(cancellationToken: TestContext.Current.CancellationToken);
    using var host = Host(database, "Development", password);
    var error = await Assert.ThrowsAsync<InvalidOperationException>(() => host.InitializeDatabaseAsync(seedDevelopmentData: true));
    Assert.Contains(password == null ? "DevelopmentSeedPassword" : "Identity initialization failed", error.Message);
    await using var after = database.CreateContext();
    Assert.Empty(await after.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await after.Roles.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await after.RevisionMetadatas.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
  }

  [Fact]
  public async Task Identity_migration_upgrade_and_rollback_preserve_existing_rows()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    await using var context = database.CreateContext();
    var migrator = context.GetService<IMigrator>();
    await migrator.MigrateAsync("20261109191739_RemoveUnusedPostGis", cancellationToken: TestContext.Current.CancellationToken);
    await context.Database.ExecuteSqlRawAsync("INSERT INTO brands (name) VALUES ('Existing brand')", cancellationToken: TestContext.Current.CancellationToken);
    await migrator.MigrateAsync(cancellationToken: TestContext.Current.CancellationToken);
    var existing = await context.Brands.SingleAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.Equal("Existing brand", existing.Name);
    var id = existing.Id;
    await migrator.MigrateAsync("20261109191739_RemoveUnusedPostGis", cancellationToken: TestContext.Current.CancellationToken);
    await using var connection = new NpgsqlConnection(database.ConnectionString);
    await connection.OpenAsync(cancellationToken: TestContext.Current.CancellationToken);
    await using var query = new NpgsqlCommand("SELECT name FROM brands WHERE id = @id", connection);
    query.Parameters.AddWithValue("id", id);
    Assert.Equal("Existing brand", await query.ExecuteScalarAsync(cancellationToken: TestContext.Current.CancellationToken));
    await migrator.MigrateAsync(cancellationToken: TestContext.Current.CancellationToken);
    context.ChangeTracker.Clear();
    Assert.Equal(id, (await context.Brands.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Id);
  }

  [Fact]
  public async Task Identity_migration_refuses_conflicting_existing_rows_without_deleting_them()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync(migrate: false);
    await using var context = database.CreateContext();
    var migrator = context.GetService<IMigrator>();
    await migrator.MigrateAsync("20261109191739_RemoveUnusedPostGis", cancellationToken: TestContext.Current.CancellationToken);
    await context.Database.ExecuteSqlRawAsync("INSERT INTO brands (name) VALUES ('Conflict'), ('CONFLICT')", cancellationToken: TestContext.Current.CancellationToken);
    var error = await Assert.ThrowsAsync<PostgresException>(() => migrator.MigrateAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(PostgresErrorCodes.UniqueViolation, error.SqlState);
    await using var connection = new NpgsqlConnection(database.ConnectionString);
    await connection.OpenAsync(cancellationToken: TestContext.Current.CancellationToken);
    await using var command = new NpgsqlCommand("SELECT name FROM brands ORDER BY id", connection);
    await using var reader = await command.ExecuteReaderAsync(cancellationToken: TestContext.Current.CancellationToken);
    var names = new List<string>();
    while (await reader.ReadAsync(cancellationToken: TestContext.Current.CancellationToken)) names.Add(reader.GetString(0));
    Assert.Equal(new[] { "Conflict", "CONFLICT" }, names);
    Assert.Contains("20261112183213_AlignCatalogIdentity", await context.Database.GetPendingMigrationsAsync(cancellationToken: TestContext.Current.CancellationToken));
  }
}
