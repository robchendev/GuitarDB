using System.Diagnostics;
using System.Net.Http.Json;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Extensions;
using Backend.Enums;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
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
    Assert.Equal(new[] { "Admin", "Moderator", "Normal" },
      await context.Roles.OrderBy(r => r.Name).Select(r => r.Name).ToArrayAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await context.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await context.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    using (var host = Host(database)) await host.RequireInitializedDatabaseAsync();
    using (var staging = Host(database, "Staging"))
    {
      await staging.InitializeDatabaseAsync(seedDevelopmentData: false);
      Assert.Empty(await context.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await context.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    }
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
    Assert.Equal(new[] { "Admin", "Moderator", "Normal" }, await after.Roles.OrderBy(r => r.Name).Select(r => r.Name).ToArrayAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal("Existing", (await after.Users.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).UserName);
    var metadata = await after.RevisionMetadatas.Include(row => row.MaterialRevision)
      .Include(row => row.MaterialConstructionGradeRevision)
      .Include(row => row.BrandRevision).Include(row => row.TunerMachineHeadRevision)
      .Include(row => row.TutorialRevision)
      .ToListAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.Equal(await after.Tutorials.CountAsync(TestContext.Current.CancellationToken)
      + await after.Brands.CountAsync(TestContext.Current.CancellationToken)
      + await after.TunerMachineHeads.CountAsync(TestContext.Current.CancellationToken), metadata.Count);
    Assert.All(metadata, row =>
    {
      Assert.Single(new object?[] { row.MaterialRevision, row.MaterialConstructionGradeRevision, row.TutorialRevision,
        row.BrandRevision, row.TunerMachineHeadRevision }.OfType<object>());
      Assert.Null(row.CreatedById);
      Assert.Equal(RevisionStatus.Committed, row.Status);
    });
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
  public async Task Development_and_staging_seed_the_same_accounts_roles_and_consistent_entity_snapshots()
  {
    foreach (var environment in new[] { "Development", "Staging" })
    {
      var ct = TestContext.Current.CancellationToken;
      await using var database = new TestDatabase();
      await database.CreateAsync(migrate: false);
      using var host = Host(database, environment, "Disposable-seed-password-42");
      await host.InitializeDatabaseAsync(seedDevelopmentData: environment == "Development");
      await host.RequireInitializedDatabaseAsync();
      using var scope = host.Services.CreateScope();
      var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
      var admin = await users.FindByNameAsync("admin");
      Assert.NotNull(admin);
      Assert.True(await users.CheckPasswordAsync(admin, "Disposable-seed-password-42"));
      Assert.Equal(new[] { "Admin", "Moderator", "Normal" }, (await users.GetRolesAsync(admin)).Order());
      await using var context = database.CreateContext();
      Assert.Equal(admin.Id, (await context.Users.SingleAsync(ct)).Id);

      void AssertSnapshot<TEntity, TRevision>(TEntity entity, TRevision snapshot)
        where TEntity : class
        where TRevision : class, IRevisionEntity
      {
        var snapshotProperties = context.Entry(snapshot).Properties.ToDictionary(property => property.Metadata.Name);
        foreach (var property in context.Entry(entity).Properties
          .Where(property => !property.Metadata.IsShadowProperty()
            && property.Metadata.Name is not ("Id" or "IsLocked" or "RowVersion")))
          if (snapshotProperties.TryGetValue(property.Metadata.Name, out var snapshotProperty))
            Assert.Equal(property.CurrentValue, snapshotProperty.CurrentValue);
          else
            Assert.Null(property.CurrentValue);
      }

      var brands = await context.Brands.Include(brand => brand.Revisions).ToListAsync(ct);
      Assert.Equal(new[] { "D'Addario", "Elixir", "Epiphone", "Fender", "Gibson", "Gotoh", "Martin Guitars", "Taylor Guitars", "Yamaha" },
        brands.Select(brand => brand.Name).Order(StringComparer.Ordinal));
      Assert.All(brands, brand => AssertSnapshot(brand, Assert.Single(brand.Revisions)));
      var luthiers = await context.Luthiers.Include(luthier => luthier.Revisions).ToListAsync(ct);
      Assert.Equal(new[] { "Andreas Cuntz", "Michael Greenfield" }, luthiers.Select(luthier => luthier.Name).Order());
      Assert.All(luthiers, luthier => AssertSnapshot(luthier, Assert.Single(luthier.Revisions)));

      var expectedModels = new Dictionary<string, (string? Brand, string? Luthier, GuitarType Type)>
      {
        ["114ce"] = ("Taylor Guitars", null, GuitarType.Acoustic),
        ["GS Mini Mahogany"] = ("Taylor Guitars", null, GuitarType.Acoustic),
        ["D-28"] = ("Martin Guitars", null, GuitarType.Acoustic),
        ["D-18"] = ("Martin Guitars", null, GuitarType.Acoustic),
        ["FG800"] = ("Yamaha", null, GuitarType.Acoustic),
        ["FS800"] = ("Yamaha", null, GuitarType.Acoustic),
        ["J-45 Standard"] = ("Gibson", null, GuitarType.Acoustic),
        ["Hummingbird Standard"] = ("Gibson", null, GuitarType.Acoustic),
        ["CD-60S"] = ("Fender", null, GuitarType.Acoustic),
        ["Songmaker DR-100"] = ("Epiphone", null, GuitarType.Acoustic),
        ["G1"] = (null, "Michael Greenfield", GuitarType.Acoustic),
        ["G2"] = (null, "Michael Greenfield", GuitarType.Acoustic),
        ["CWG23s+ IndianRose M Mike Dawes"] = (null, "Andreas Cuntz", GuitarType.Acoustic),
        ["CWP 00 Marie"] = (null, "Andreas Cuntz", GuitarType.Acoustic),
        ["C40II"] = ("Yamaha", null, GuitarType.Classical),
        ["Player II Modified Stratocaster"] = ("Fender", null, GuitarType.SolidBodyElectric),
        ["ES-335"] = ("Gibson", null, GuitarType.HollowOrSemiHollowElectric)
      };
      var guitars = await context.Guitars.Include(guitar => guitar.Brand).Include(guitar => guitar.Luthier)
        .Include(guitar => guitar.Revisions).ToListAsync(ct);
      Assert.Equal(expectedModels.Keys.Order(), guitars.Select(guitar => guitar.Name).Order());
      Assert.All(guitars, guitar =>
      {
        Assert.Equal(expectedModels[guitar.Name], (guitar.Brand?.Name, guitar.Luthier?.Name, guitar.GuitarType));
        Assert.Equal(6, guitar.NumberOfStrings);
        AssertSnapshot(guitar, Assert.Single(guitar.Revisions));
      });
      Assert.All(luthiers, luthier => Assert.Equal(2, guitars.Count(guitar => guitar.LuthierId == luthier.Id)));

      var guitarists = await context.Guitarists.Include(guitarist => guitarist.Revisions).ToListAsync(ct);
      Assert.Equal(new[] { "Alexandr Misko", "Andy McKee", "Antoine Dufour", "Don Ross", "Eddie van der Meer",
        "Jon Gomm", "Kaki King", "Kotaro Oshio", "Mike Dawes", "Sungha Jung", "Tommy Emmanuel" },
        guitarists.Select(guitarist => guitarist.Name).Order(StringComparer.Ordinal));
      Assert.All(guitarists, guitarist =>
      {
        var snapshot = Assert.Single(guitarist.Revisions);
        AssertSnapshot(guitarist, snapshot);
        Assert.Single(guitarist.Websites);
        Assert.Equal(guitarist.Websites.Select(website => (website.Position, website.Url)),
          snapshot.Websites.Select(website => (website.Position, website.Url)));
        Assert.Equal(guitarist.Guitars.Select(link => (link.GuitarId, link.IsPrimary, link.StartDate, link.EndDate)),
          snapshot.Guitars.Select(link => (link.GuitarId, link.IsPrimary, link.StartDate, link.EndDate)));
        Assert.Empty(guitarist.Brands);
        Assert.Equal(guitarist.Luthiers.Select(link => (link.LuthierId, link.StartDate, link.EndDate)),
          snapshot.Luthiers.Select(link => (link.LuthierId, link.StartDate, link.EndDate)));
      });
      var mike = Assert.Single(guitarists, guitarist => guitarist.Name == "Mike Dawes");
      var signature = Assert.Single(guitars, guitar => guitar.Name == "CWG23s+ IndianRose M Mike Dawes");
      Assert.Equal(signature.Id, Assert.Single(mike.Guitars).GuitarId);
      Assert.Equal(signature.LuthierId, Assert.Single(mike.Luthiers).LuthierId);
      Assert.Equal(650m, signature.ScaleLength);
      Assert.Equal(22, signature.NumberOfFrets);
      Assert.Equal("Sitka Spruce", (await context.Materials.SingleAsync(material => material.Id == signature.TopMaterialId, ct)).Name);

      var strings = await context.StringSets.Include(set => set.Brand).Include(set => set.Revisions).ToListAsync(ct);
      Assert.Equal(new[]
      {
        ("11052", "Elixir", "80/20 Bronze", "Light (.012-.053)"),
        ("16052", "Elixir", "Phosphor Bronze", "Light (.012-.053)"),
        ("EJ11", "D'Addario", "80/20 Bronze", "Light (.012-.053)"),
        ("EJ16", "D'Addario", "Phosphor Bronze", "Light (.012-.053)"),
        ("EJ17", "D'Addario", "Phosphor Bronze", "Medium (.013-.056)")
      }, strings.OrderBy(set => set.Name).Select(set => (set.Name, set.Brand!.Name, set.WrapMaterial, set.Gauge)));
      Assert.All(strings, set => AssertSnapshot(set, Assert.Single(set.Revisions)));
      var pickups = await context.Pickups.Include(pickup => pickup.Brand).Include(pickup => pickup.Revisions).ToListAsync(ct);
      Assert.Equal(new[] { ("Burstbucker Type 1", "Gibson"), ("Expression System 2", "Taylor Guitars") },
        pickups.OrderBy(pickup => pickup.Name).Select(pickup => (pickup.Name, pickup.Brand!.Name)));
      Assert.All(pickups, pickup => AssertSnapshot(pickup, Assert.Single(pickup.Revisions)));
      var taylor = Assert.Single(guitars, guitar => guitar.Name == "114ce");
      Assert.Equal(Assert.Single(pickups, pickup => pickup.Name == "Expression System 2").Id, Assert.Single(taylor.Pickups).PickupId);
      Assert.Equal(taylor.Pickups.Select(pickup => (pickup.Ordinal, pickup.PickupId, pickup.PickupText, pickup.Position)),
        Assert.Single(taylor.Revisions).Pickups.Select(pickup => (pickup.Ordinal, pickup.PickupId, pickup.PickupText, pickup.Position)));

      var thread = await context.ForumThreads.Include(thread => thread.Posts).SingleAsync(ct);
      Assert.Equal("Hello world!", thread.Title);
      Assert.Equal(new[] { "general" }, thread.Boards);
      var post = Assert.Single(thread.Posts);
      Assert.Equal("Hello world!", post.Body);
      Assert.Equal(admin.Id, post.AuthorId);
      Assert.Equal(1, post.Number);
      Assert.Equal(1, await context.ForumPosts.CountAsync(ct));
      Assert.Empty(await context.SoundProfileVotes.ToListAsync(ct));
      Assert.Empty(await context.GuitarReviews.ToListAsync(ct));

      var metadata = await context.RevisionMetadatas.Include(m => m.GuitarRevision).Include(m => m.PickupRevision)
        .Include(m => m.BrandRevision).Include(m => m.LuthierRevision).Include(m => m.GuitaristRevision)
        .Include(m => m.StringSetRevision).Include(m => m.MaterialRevision)
        .Include(m => m.MaterialConstructionGradeRevision)
        .Include(m => m.TunerMachineHeadRevision)
        .Include(m => m.TutorialRevision)
        .ToListAsync(cancellationToken: TestContext.Current.CancellationToken);
      Assert.Equal(brands.Count + luthiers.Count + guitars.Count + guitarists.Count + strings.Count + pickups.Count
        + await context.Tutorials.CountAsync(ct) + await context.TunerMachineHeads.CountAsync(ct), metadata.Count);
      Assert.All(metadata, row =>
      {
        Assert.Single(new object?[] { row.GuitarRevision, row.BrandRevision, row.LuthierRevision, row.GuitaristRevision,
          row.StringSetRevision, row.MaterialRevision, row.MaterialConstructionGradeRevision, row.TutorialRevision,
          row.PickupRevision, row.TunerMachineHeadRevision }.OfType<object>());
        Assert.Equal(RevisionStatus.Committed, row.Status);
        Assert.Equal(1, row.Version);
        Assert.Null(row.CreatedById);
      });
      host.Services.GetRequiredService<IConfiguration>()["DevelopmentSeedPassword"] = "Changed-configuration-password-42";
      await host.InitializeDatabaseAsync(seedDevelopmentData: false);
      await host.InitializeDatabaseAsync(seedDevelopmentData: false);
      await host.RequireInitializedDatabaseAsync();
      if (environment == "Development")
      {
        var refusal = await Assert.ThrowsAsync<InvalidOperationException>(() => host.InitializeDatabaseAsync(seedDevelopmentData: true));
        Assert.Contains("requires an empty", refusal.Message);
      }
      Assert.Equal(metadata.Count, await context.RevisionMetadatas.CountAsync(ct));
      Assert.Equal(expectedModels.Count, await context.Guitars.CountAsync(ct));
      Assert.Equal(11, await context.Guitarists.CountAsync(ct));
      Assert.Equal(1, await context.Users.CountAsync(ct));
      Assert.Equal(admin.PasswordHash, await context.Users.AsNoTracking().Select(user => user.PasswordHash).SingleAsync(ct));
      Assert.Equal(post.Id, (await context.ForumPosts.SingleAsync(ct)).Id);

      await using var factory = new ApiFactory(database.ConnectionString);
      using var client = factory.CreateClient();
      using var response = await client.GetAsync($"/api/forums/threads/{thread.Id}", ct);
      response.EnsureSuccessStatusCode();
      foreach (var brand in brands)
      {
        var detail = await client.GetFromJsonAsync<BrandDto>($"/api/brands/{brand.Id}", ct);
        Assert.NotNull(detail);
        Assert.Equal(guitars.Any(guitar => guitar.BrandId == brand.Id), detail.HasGuitars);
      }
    }
  }

  [Fact]
  public async Task Development_seed_refuses_populated_database_and_rolls_back_role_initialization()
  {
    await using var database = new TestDatabase();
    await database.CreateAsync();
    await using (var context = database.CreateContext())
    {
      await context.Roles.ExecuteDeleteAsync(cancellationToken: TestContext.Current.CancellationToken);
      context.ForumThreads.Add(new ForumThread { Title = "Existing forum data", Boards = ["general"] });
      await context.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    }
    using var host = Host(database, "Development", "Valid-test-password-42");
    var error = await Assert.ThrowsAsync<InvalidOperationException>(() => host.InitializeDatabaseAsync(seedDevelopmentData: true));
    Assert.Contains("requires an empty", error.Message);
    await using var after = database.CreateContext();
    Assert.Equal("Existing forum data", (await after.ForumThreads.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Title);
    Assert.Empty(await after.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await after.Roles.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await after.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));

    using var staging = Host(database, "Staging");
    await staging.InitializeDatabaseAsync(seedDevelopmentData: false);
    await staging.InitializeDatabaseAsync(seedDevelopmentData: false);
    await staging.RequireInitializedDatabaseAsync();
    Assert.Equal("Existing forum data", (await after.ForumThreads.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Title);
    Assert.Empty(await after.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Empty(await after.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(new[] { "Admin", "Moderator", "Normal" },
      await after.Roles.OrderBy(role => role.Name).Select(role => role.Name).ToArrayAsync(cancellationToken: TestContext.Current.CancellationToken));
  }

  [Theory]
  [InlineData(null)]
  [InlineData("weak")]
  public async Task Missing_or_invalid_seed_credentials_fail_visibly_without_partial_users_or_roles(string? password)
  {
    foreach (var environment in new[] { "Development", "Staging" })
    {
      await using var database = new TestDatabase();
      await database.CreateAsync();
      await using (var context = database.CreateContext()) await context.Roles.ExecuteDeleteAsync(cancellationToken: TestContext.Current.CancellationToken);
      using var host = Host(database, environment, password);
      var error = await Assert.ThrowsAsync<InvalidOperationException>(() =>
        host.InitializeDatabaseAsync(seedDevelopmentData: environment == "Development"));
      Assert.Contains(password == null ? "DevelopmentSeedPassword" : "Identity initialization failed", error.Message);
      await using var after = database.CreateContext();
      Assert.Empty(await after.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await after.Roles.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Empty(await after.RevisionMetadatas.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
    }
  }

}
