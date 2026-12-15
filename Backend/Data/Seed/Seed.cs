namespace Backend.Data.Seed;

using System.Text.Json;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Common;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

public class Seed
{
  private const string SeedDataDir = "Data/Seed/SeedData";
  public static IReadOnlyList<string> RequiredRoles => ApplicationRoles.All;

  public static async Task SeedRoles(RoleManager<Role> roleManager)
  {
    foreach (var role in RequiredRoles)
    {
      if (!await roleManager.RoleExistsAsync(role))
        RequireSuccess(await roleManager.CreateAsync(new Role { Name = role }));
    }
  }

  public static async Task SeedUsers(UserManager<User> userManager, string password)
  {
    var seedPath = Path.Combine(SeedDataDir, "Users.json");
    var seedData = await File.ReadAllTextAsync(seedPath);
    var users = JsonSerializer.Deserialize<List<User>>(seedData, options)
      ?? throw new InvalidOperationException("User seed data contained no valid users.");

    foreach (var user in users)
    {
      if (user.UserName == null)
      {
        throw new InvalidOperationException("User seed data is missing a username.");
      }

      RequireSuccess(await userManager.CreateAsync(user, password));
      RequireSuccess(await userManager.AddToRoleAsync(user, ApplicationRoles.Normal));
    }

    var admin = new User { UserName = "admin" };
    RequireSuccess(await userManager.CreateAsync(admin, password));
    RequireSuccess(await userManager.AddToRolesAsync(admin, [ApplicationRoles.Normal, ApplicationRoles.Admin, ApplicationRoles.Moderator]));
  }

  public static async Task SeedCountriesAsync(DataContext context)
  {
    var existingIds = (await context.Countries.Select(country => country.Id).ToListAsync())
      .ToHashSet(StringComparer.Ordinal);
    var countries = await LoadSeedDataAsync<Country>("Countries.json");
    context.Countries.AddRange(countries.Where(country => !existingIds.Contains(country.Id)));
    await context.SaveChangesAsync();
  }

  public static async Task SeedMaterialConstructionGradesAsync(DataContext context)
  {
    if (await context.MaterialConstructionGrades.AnyAsync() || await context.MaterialConstructionGradeRevisions.AnyAsync())
      return;

    var entries = await LoadSeedDataAsync<MaterialConstructionGrade>("MaterialConstructionGrades.json");
    var baselines = entries.Select(_ => new RevisionMetadata
    {
      Status = RevisionStatus.Committed,
      Version = 1,
      Comment = "Initial construction / grade seed"
    }).ToArray();
    context.RevisionMetadatas.AddRange(baselines);
    await context.SaveChangesAsync();
    foreach (var (entry, metadata) in entries.Zip(baselines))
      entry.Revisions.Add(new MaterialConstructionGradeRevision(metadata.Id) { Name = entry.Name });
    context.MaterialConstructionGrades.AddRange(entries);
    await context.SaveChangesAsync();
  }

  public static async Task SeedMaterialsAsync(DataContext context)
  {
    // Do not reinsert defaults after someone renames or deletes an entry.
    if (await context.Materials.AnyAsync() || await context.MaterialRevisions.AnyAsync())
      return;

    await SeedTable<Material>(context, "Materials.json");
    var materials = await context.Materials.OrderBy(m => m.Id).ToListAsync();
    var baselines = materials.Select(_ => new RevisionMetadata
    {
      Status = RevisionStatus.Committed,
      Version = 1,
      Comment = "Initial material seed"
    }).ToArray();
    context.RevisionMetadatas.AddRange(baselines);
    await context.SaveChangesAsync();
    context.MaterialRevisions.AddRange(materials.Zip(baselines, (material, metadata) =>
      new MaterialRevision(metadata.Id) { MaterialId = material.Id, Name = material.Name }));
    await context.SaveChangesAsync();
  }

  public static async Task SeedTable<T>(DataContext context, string seedFileName) where T : class
  {
    var entityType = context.Model.FindEntityType(typeof(T));
    if (entityType == null)
    {
      throw new InvalidOperationException($"Cannot seed unrecognized entity {typeof(T).Name}.");
    }

    var dbSet = context.Set<T>();
    if (await dbSet.AnyAsync())
    {
      Console.WriteLine($"{typeof(T).Name} is not an empty table. Skipping seed.");
      return;
    }

    await dbSet.AddRangeAsync(await LoadSeedDataAsync<T>(seedFileName));
    await context.SaveChangesAsync();
    Console.WriteLine($"Successfully seeded {typeof(T).Name} data.");
  }

  private static async Task<List<T>> LoadSeedDataAsync<T>(string seedFileName)
  {
    var seedPath = Path.Combine(SeedDataDir, seedFileName);

    if (!File.Exists(seedPath))
    {
      throw new FileNotFoundException($"Seed file not found at {seedPath}");
    }

    var seedData = await File.ReadAllTextAsync(seedPath);
    return JsonSerializer.Deserialize<List<T>>(seedData, options)
      ?? throw new InvalidOperationException($"Seed file {seedFileName} contained no valid data.");
  }

  private static void RequireSuccess(IdentityResult result)
  {
    if (!result.Succeeded)
      throw new InvalidOperationException($"Identity initialization failed: {string.Join(", ", result.Errors.Select(error => error.Description))}");
  }

  private static readonly JsonSerializerOptions options = new()
  {
    PropertyNameCaseInsensitive = true
  };
}
