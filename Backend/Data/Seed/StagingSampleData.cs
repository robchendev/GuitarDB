using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data.Seed;

internal static class StagingSampleData
{
  private const string RevisionComment = "Initial fictional staging data";
  private const string Description = "Fictional staging sample.";

  public static async Task InitializeAsync(DataContext context)
  {
    // The committed sample revisions are the marker, even if someone renames a sample later.
    if (await context.RevisionMetadatas.AnyAsync(revision => revision.Comment == RevisionComment && revision.CreatedById == null))
      return;

    const int guitarsPerCountry = 5;
    const int guitaristsPerCountry = 2;
    string[] countries = ["ca", "jp", "nz", "us", "se", "br"];
    var metadata = Enumerable.Range(0, countries.Length * (2 + guitarsPerCountry + guitaristsPerCountry))
      .Select(_ => InitialRevision()).ToArray();
    context.RevisionMetadatas.AddRange(metadata);
    await context.SaveChangesAsync();
    var revisions = new Queue<RevisionMetadata>(metadata);

    for (var i = 0; i < countries.Length; i++)
    {
      var number = i + 1;
      var country = countries[i];
      var brand = new Brand { Name = $"Sample Quillora Brand {number}", CountryId = country, Description = Description };
      var brandRevision = revisions.Dequeue();
      brand.Revisions.Add(new BrandRevision(brandRevision.Id)
      {
        Brand = brand,
        Name = brand.Name,
        CountryId = country,
        Description = Description,
        RevisionMetadata = brandRevision
      });
      var luthier = new Luthier { Name = $"Sample Zephryl Workshop {number}", CountryId = country, Description = Description };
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

      var guitars = Enumerable.Range(1, guitarsPerCountry).Select(model =>
      {
        var guitar = new Guitar
        {
          Name = $"Sample Virelune {number}-{model}",
          Brand = brand,
          Luthier = luthier,
          CountryId = country,
          Description = Description,
          NumberOfStrings = model == 5 ? 7 : 6
        };
        var guitarRevision = revisions.Dequeue();
        guitar.Revisions.Add(new GuitarRevision(guitarRevision.Id)
        {
          Guitar = guitar,
          Name = guitar.Name,
          Brand = brand,
          Luthier = luthier,
          CountryId = country,
          Description = Description,
          NumberOfStrings = guitar.NumberOfStrings,
          RevisionMetadata = guitarRevision
        });
        return guitar;
      }).ToArray();
      context.AddRange(guitars);

      foreach (var (model, guitar) in guitars.Take(guitaristsPerCountry).Index())
      {
        var guitarist = new Guitarist
        {
          Name = $"Sample Rellivane Player {number}-{model + 1}",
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

  private static RevisionMetadata InitialRevision()
    => new() { Status = RevisionStatus.Committed, Version = 1, Comment = RevisionComment };
}
