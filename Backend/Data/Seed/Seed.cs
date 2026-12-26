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

  public static async Task<User> SeedAdminAsync(UserManager<User> userManager, string password)
  {
    var admin = new User { UserName = "admin" };
    RequireSuccess(await userManager.CreateAsync(admin, password));
    RequireSuccess(await userManager.AddToRolesAsync(admin, [ApplicationRoles.Normal, ApplicationRoles.Admin, ApplicationRoles.Moderator]));
    return admin;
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

    await SeedTable<MaterialConstructionGrade>(context, "MaterialConstructionGrades.json");
  }

  public static async Task SeedMaterialsAsync(DataContext context)
  {
    // Do not reinsert defaults after someone renames or deletes an entry.
    if (await context.Materials.AnyAsync() || await context.MaterialRevisions.AnyAsync())
      return;

    await SeedTable<Material>(context, "Materials.json");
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

  internal static async Task<List<T>> LoadSeedDataAsync<T>(string seedFileName)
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
