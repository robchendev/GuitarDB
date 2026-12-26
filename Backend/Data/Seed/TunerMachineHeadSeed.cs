using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data.Seed;

internal static class TunerMachineHeadSeed
{
  public static async Task InitializeAsync(DataContext context, IServiceProvider services)
  {
    // Existing revisions also record renamed or deleted defaults.
    if (await context.TunerMachineHeads.AnyAsync() || await context.TunerMachineHeadRevisions.AnyAsync())
      return;

    foreach (var input in await Seed.LoadSeedDataAsync<TunerSeed>("TunerMachineHeads.json"))
    {
      var normalizedBrand = input.BrandName.ToLowerInvariant();
      var brand = await context.Brands.SingleOrDefaultAsync(b =>
        EF.Property<string>(b, "NormalizedName") == normalizedBrand);
      brand ??= await SeedData.AddBaselineAsync<Brand, BrandRevision, BrandCreateRevisionDto>(
        context, services, new BrandCreateRevisionDto { Name = input.BrandName, Comment = "Initial revision" });
      input.BrandId = brand.Id;
      await SeedData.AddBaselineAsync<TunerMachineHead, TunerMachineHeadRevision, TunerMachineHeadCreateRevisionDto>(
        context, services, input);
    }
  }

  private sealed class TunerSeed : TunerMachineHeadCreateRevisionDto
  {
    public required string BrandName { get; set; }
  }
}
