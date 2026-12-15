using Backend.Data;
using Backend.Data.Seed;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using System.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Backend.Extensions;

public static class HostExtensions
{
  public static async Task RequireInitializedDatabaseAsync(this IHost host)
  {
    using var scope = host.Services.CreateScope();
    var context = scope.ServiceProvider.GetRequiredService<DataContext>();
    if ((await context.Database.GetPendingMigrationsAsync()).Any())
      throw new InvalidOperationException("Database migrations are pending. Run with --InitializeDatabase=true before starting the API.");
    var roleManager = scope.ServiceProvider.GetRequiredService<RoleManager<Role>>();
    foreach (var role in Seed.RequiredRoles)
    {
      if (!await roleManager.RoleExistsAsync(role))
        throw new InvalidOperationException("Required roles are missing. Run with --InitializeDatabase=true before starting the API.");
    }
  }

  public static async Task InitializeDatabaseAsync(this IHost host, bool seedDevelopmentData)
  {
    var environment = host.Services.GetRequiredService<IHostEnvironment>();
    if (seedDevelopmentData && !environment.IsDevelopment())
      throw new InvalidOperationException("Development data may only be seeded in Development.");

    using var scope = host.Services.CreateScope();
    var services = scope.ServiceProvider;
    var context = services.GetRequiredService<DataContext>();
    await context.Database.MigrateAsync();
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
    // Roles are committed with the seeds, so a failed first initialization can still be retried.
    var seedStagingSamples = environment.IsStaging()
      && !await context.Roles.AnyAsync()
      && !await HasEntriesOrUsersAsync(context);
    await Seed.SeedRoles(services.GetRequiredService<RoleManager<Role>>());
    if (seedDevelopmentData)
    {
      if (await HasEntriesOrUsersAsync(context))
        throw new InvalidOperationException("Development seeding requires an empty entity and user database. Existing data was not changed.");

      var password = services.GetRequiredService<IConfiguration>()["DevelopmentSeedPassword"]
        ?? throw new InvalidOperationException("Set DevelopmentSeedPassword privately before seeding development users.");
      await Seed.SeedUsers(services.GetRequiredService<UserManager<User>>(), password);
      await Seed.SeedTable<RevisionMetadata>(context, "RevisionMetadatas.json");
      await Seed.SeedTable<Country>(context, "Countries.json");
      await Seed.SeedTable<GuitarType>(context, "GuitarTypes.json");
      await Seed.SeedTable<GuitarBodyShape>(context, "GuitarBodyShapes.json");
      await Seed.SeedTable<GuitarBracingType>(context, "GuitarBracingTypes.json");
      await Seed.SeedMaterialsAsync(context);
      await Seed.SeedTable<MaterialConstruction>(context, "MaterialConstructions.json");
      await Seed.SeedTable<MaterialGrade>(context, "MaterialGrades.json");
      await Seed.SeedTable<Brand>(context, "Brands.json");
      await Seed.SeedTable<BrandRevision>(context, "BrandRevisions.json");
      await Seed.SeedTable<StringSet>(context, "StringSets.json");
      await Seed.SeedTable<StringSetRevision>(context, "StringSetRevisions.json");
      await Seed.SeedTable<Luthier>(context, "Luthiers.json");
      await Seed.SeedTable<LuthierRevision>(context, "LuthierRevisions.json");
      await Seed.SeedTable<Guitar>(context, "Guitars.json");
      await Seed.SeedTable<GuitarRevision>(context, "GuitarRevisions.json");
    }
    else
    {
      await Seed.SeedMaterialsAsync(context);
    }

    await Seed.SeedCountriesAsync(context);
    await Seed.SeedMaterialOptionsAsync(context);
    if (seedStagingSamples)
      await StagingSampleData.InitializeAsync(context);

    await transaction.CommitAsync();
  }

  private static async Task<bool> HasEntriesOrUsersAsync(DataContext context)
    => await context.Users.AnyAsync() || await context.RevisionMetadatas.AnyAsync()
      || await context.Brands.AnyAsync() || await context.Luthiers.AnyAsync() || await context.Guitars.AnyAsync()
      || await context.Guitarists.AnyAsync() || await context.Pickups.AnyAsync() || await context.StringSets.AnyAsync();
}
