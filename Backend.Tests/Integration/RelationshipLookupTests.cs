using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;

namespace Backend.Tests.Integration;

public sealed class RelationshipLookupTests : ApiTest
{
  [Fact]
  public async Task Guitar_lookup_orders_exact_partial_and_brand_only_matches()
  {
    var taylor = new Brand { Name = "Taylor" };
    var other = new Brand { Name = "Other" };
    var mini = new Brand { Name = "Mini" };
    Guitar[] guitars =
    [
      new() { GuitarType = GuitarType.Acoustic, Name = "Mini", Brand = taylor },
      new() { GuitarType = GuitarType.Acoustic, Name = "Mini Pro", Brand = other },
      new() { GuitarType = GuitarType.Acoustic, Name = "Studio", Brand = mini },
      new() { GuitarType = GuitarType.Acoustic, Name = "Mini Plus", Brand = other }
    ];
    await InDatabase(async db =>
    {
      db.Brands.AddRange(taylor, other, mini);
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      // Save each guitar separately so generated IDs follow this order.
      foreach (var guitar in guitars)
      {
        db.Guitars.Add(guitar);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      }
    });

    using var response = await Anonymous.GetAsync("/api/guitars/lookup?name=Mini", TestContext.Current.CancellationToken);
    var options = await Read<GuitarOptionDto[]>(response);
    Assert.Equal(new[] { guitars[0].Id, guitars[3].Id, guitars[1].Id, guitars[2].Id },
      options.Select(option => option.Id));
  }

  [Fact]
  public async Task Guitar_lookup_prioritizes_literal_names_with_standalone_hyphens()
  {
    var exact = new Guitar { GuitarType = GuitarType.Acoustic, Name = "Les Paul Standard - 50s" };
    var partial = new Guitar { GuitarType = GuitarType.Acoustic, Name = "Les Paul Standard - 50s Plus" };
    await InDatabase(async db =>
    {
      // Save separately so the newer partial match wins any descending-ID tie.
      db.Guitars.Add(exact);
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      db.Guitars.Add(partial);
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });

    var name = Uri.EscapeDataString("Les Paul Standard - 50s");
    using var response = await Anonymous.GetAsync($"/api/guitars/lookup?name={name}", TestContext.Current.CancellationToken);
    var options = await Read<GuitarOptionDto[]>(response);
    Assert.Equal(new[] { exact.Id, partial.Id }, options.Select(option => option.Id));
  }
}
