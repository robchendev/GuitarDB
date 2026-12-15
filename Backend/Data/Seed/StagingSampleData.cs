using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data.Seed;

internal static class StagingSampleData
{
  private const string RevisionComment = "Initial fictional staging data";
  private const string Description = "Fictional staging sample.";
  private const int GuitarsPerCountry = 5;
  private const int GuitaristsPerCountry = 2;
  private static readonly string[] Countries = ["ca", "jp", "nz", "us", "se", "br"];

  private static readonly (string Top, string Back, string Grade)[] Woods =
  [
    ("Sitka Spruce", "Indian Rosewood", "AA"),
    ("Western Red Cedar", "Mahogany", "AAA"),
    ("Adirondack Spruce", "Walnut", "AAAA"),
    ("Engelmann Spruce", "Maple", "AA"),
    ("Sitka Spruce", "Sapele", "A")
  ];

  public static async Task InitializeAsync(DataContext context)
  {
    var woods = await LoadWoodsAsync(context);
    var metadata = Enumerable.Range(0, Countries.Length * (2 + GuitarsPerCountry + GuitaristsPerCountry))
      .Select(_ => InitialRevision()).ToArray();
    context.RevisionMetadatas.AddRange(metadata);
    await context.SaveChangesAsync();
    var revisions = new Queue<RevisionMetadata>(metadata);

    for (var i = 0; i < Countries.Length; i++)
    {
      var number = i + 1;
      var country = Countries[i];
      var brand = new Brand { Name = $"Brand {number}", CountryId = country, Description = Description };
      var brandRevision = revisions.Dequeue();
      brand.Revisions.Add(new BrandRevision(brandRevision.Id)
      {
        Brand = brand,
        Name = brand.Name,
        CountryId = country,
        Description = Description,
        RevisionMetadata = brandRevision
      });
      var luthier = new Luthier { Name = $"Luthier {number}", CountryId = country, Description = Description };
      var luthierRevision = revisions.Dequeue();
      luthier.Revisions.Add(new LuthierRevision(luthierRevision.Id)
      {
        Luthier = luthier,
        Name = luthier.Name,
        CountryId = country,
        Description = Description,
        RevisionMetadata = luthierRevision
      });
      context.Add(brand);
      context.Add(luthier);

      var guitars = Enumerable.Range(1, GuitarsPerCountry).Select(model =>
      {
        var index = i * GuitarsPerCountry + model - 1;
        var wood = woods[(index + i) % woods.Length];
        var guitar = new Guitar
        {
          Name = $"Guitar {index + 1}",
          Brand = brand,
          Luthier = luthier,
          CountryId = country,
          Description = Description,
          NumberOfStrings = model == GuitarsPerCountry ? 7 : 6
        };
        var guitarRevision = revisions.Dequeue();
        var revision = new GuitarRevision(guitarRevision.Id)
        {
          Guitar = guitar,
          Name = guitar.Name,
          Brand = brand,
          Luthier = luthier,
          CountryId = country,
          Description = Description,
          NumberOfStrings = guitar.NumberOfStrings,
          RevisionMetadata = guitarRevision
        };
        ApplyWoods(guitar, wood);
        ApplyWoods(revision, wood);
        guitar.Revisions.Add(revision);
        return guitar;
      }).ToArray();
      context.AddRange(guitars);

      foreach (var (model, guitar) in guitars.Take(GuitaristsPerCountry).Index())
      {
        var guitarist = new Guitarist
        {
          Name = $"Guitarist {i * GuitaristsPerCountry + model + 1}",
          CountryId = country,
          Description = Description,
          Guitars = [new GuitaristGuitar { Guitar = guitar, IsPrimary = true }]
        };
        var guitaristRevision = revisions.Dequeue();
        guitarist.Revisions.Add(new GuitaristRevision(guitaristRevision.Id)
        {
          Guitarist = guitarist,
          Name = guitarist.Name,
          CountryId = country,
          Description = Description,
          Guitars = [new GuitaristGuitar { Guitar = guitar, IsPrimary = true }],
          RevisionMetadata = guitaristRevision
        });
        context.Add(guitarist);
      }
    }

    await context.SaveChangesAsync();
  }

  private static async Task<SampleWood[]> LoadWoodsAsync(DataContext context)
  {
    var materials = (await context.Materials.OrderBy(material => material.Id).ToListAsync())
      .ToLookup(material => material.Name.Trim(), StringComparer.OrdinalIgnoreCase);
    var grades = (await context.MaterialConstructionGrades.OrderBy(grade => grade.Id).ToListAsync())
      .ToLookup(grade => grade.Name.Trim(), StringComparer.OrdinalIgnoreCase);
    return Woods.Select(wood => new SampleWood(
      materials[wood.Top].First().Id, materials[wood.Back].First().Id, grades[wood.Grade].First().Id)).ToArray();
  }

  private static void ApplyWoods(BaseGuitarEntity guitar, SampleWood woods)
  {
    guitar.TopMaterialId = woods.TopId;
    guitar.TopMaterialConstructionGradeId = woods.GradeId;
    guitar.BackMaterialId = woods.BackId;
    guitar.SidesMaterialId = woods.BackId;
  }

  private readonly record struct SampleWood(int TopId, int BackId, int GradeId);

  private static RevisionMetadata InitialRevision()
    => new() { Status = RevisionStatus.Committed, Version = 1, Comment = RevisionComment };
}
