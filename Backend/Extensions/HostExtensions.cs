using Backend.Data;
using Backend.Data.Seed;
using Backend.Entities;
using Backend.Entities.Catalog;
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
    var seedStagingData = environment.IsStaging()
      && !await context.Roles.AnyAsync()
      && !await HasEntriesOrUsersAsync(context);
    await Seed.SeedRoles(services.GetRequiredService<RoleManager<Role>>());
    if (seedDevelopmentData || seedStagingData)
    {
      if (await HasEntriesOrUsersAsync(context))
        throw new InvalidOperationException("Development seeding requires an empty entity and user database. Existing data was not changed.");

      var password = services.GetRequiredService<IConfiguration>()["DevelopmentSeedPassword"]
        ?? throw new InvalidOperationException("Set DevelopmentSeedPassword privately before seeding development users.");
      var admin = await Seed.SeedAdminAsync(services.GetRequiredService<UserManager<User>>(), password);
      await Seed.SeedTable<Country>(context, "Countries.json");
      await Seed.SeedTable<GuitarBodyShape>(context, "GuitarBodyShapes.json");
      await Seed.SeedTable<GuitarBracingType>(context, "GuitarBracingTypes.json");
      await Seed.SeedMaterialsAsync(context);
      await Seed.SeedMaterialConstructionGradesAsync(context);
      await SeedData.InitializeAsync(context, services, admin);
    }
    else
    {
      await Seed.SeedMaterialsAsync(context);
      await Seed.SeedMaterialConstructionGradesAsync(context);
    }

    await Seed.SeedCountriesAsync(context);
    await TunerMachineHeadSeed.InitializeAsync(context, services);
    await TutorialImport.InitializeAsync(context);

    await transaction.CommitAsync();
  }

  private static async Task<bool> HasEntriesOrUsersAsync(DataContext context)
    => await context.Users.AnyAsync() || await context.RevisionMetadatas.AnyAsync()
      || await context.Brands.AnyAsync() || await context.Luthiers.AnyAsync() || await context.Guitars.AnyAsync()
      || await context.Guitarists.AnyAsync() || await context.Pickups.AnyAsync() || await context.StringSets.AnyAsync()
      || await context.TunerMachineHeads.AnyAsync()
      || await context.ForumThreads.AnyAsync();
}
