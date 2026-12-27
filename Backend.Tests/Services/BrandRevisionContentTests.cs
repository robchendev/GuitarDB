using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Moq;

namespace Backend.Tests.Services;

public sealed class BrandRevisionContentTests : IDisposable
{
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);
  private readonly Mock<IBrandRepository> brands = new(MockBehavior.Strict);
  private readonly Mock<ICountryRepository> countries = new(MockBehavior.Strict);
  private BrandRevisionContent Content => new(context, brands.Object, countries.Object);
  public void Dispose() => context.Dispose();

  private static BrandCreateRevisionDto Input(string? description = "Original", List<string>? websites = null)
    => new()
    {
      Name = "Brand",
      Description = description,
      CountryId = "US",
      Websites = websites ?? ["https://brand.example.test", "https://shop.brand.example.test"],
      Comment = "New explanation"
    };

  [Theory]
  [InlineData(null, " \r\n\t ")]
  [InlineData(" \r\n\t ", null)]
  [InlineData("Original", "Original")]
  public void Equivalent_descriptions_are_not_content_changes(string? stored, string? submitted)
  {
    var entity = new Brand
    {
      Name = "Brand",
      Description = stored,
      CountryId = "US",
      Websites =
      [
        new BrandWebsite { Position = 0, Url = "https://brand.example.test" },
        new BrandWebsite { Position = 1, Url = "https://shop.brand.example.test" }
      ]
    };
    var snapshot = new BrandRevision(11)
    {
      Name = "Brand",
      Description = stored,
      CountryId = "US",
      Websites =
      [
        new BrandWebsite { Position = 0, Url = "https://brand.example.test" },
        new BrandWebsite { Position = 1, Url = "https://shop.brand.example.test" }
      ]
    };
    Assert.False(Content.HasChanges(entity, Input(submitted)));
    Assert.False(Content.HasChanges(snapshot, Input(submitted)));
  }

  [Theory]
  [InlineData("name")]
  [InlineData("description")]
  [InlineData("country")]
  [InlineData("clear-country")]
  [InlineData("websites")]
  [InlineData("reorder-websites")]
  public void Actual_content_changes_are_detected_for_entity_and_snapshot(string field)
  {
    var entity = new Brand
    {
      Name = "Brand",
      Description = "Original",
      CountryId = "US",
      Websites =
      [
        new BrandWebsite { Position = 0, Url = "https://brand.example.test" },
        new BrandWebsite { Position = 1, Url = "https://shop.brand.example.test" }
      ]
    };
    var snapshot = new BrandRevision(11)
    {
      Name = "Brand",
      Description = "Original",
      CountryId = "US",
      Websites =
      [
        new BrandWebsite { Position = 0, Url = "https://brand.example.test" },
        new BrandWebsite { Position = 1, Url = "https://shop.brand.example.test" }
      ]
    };
    var input = Input();
    switch (field)
    {
      case "name": input.Name = "Another brand"; break;
      case "description": input.Description = "New content"; break;
      case "country": input.CountryId = "CA"; break;
      case "clear-country": input.CountryId = null; break;
      case "websites": input.Websites = ["https://brand.example.test"]; break;
      case "reorder-websites": input.Websites = ["https://shop.brand.example.test", "https://brand.example.test"]; break;
    }
    Assert.True(Content.HasChanges(entity, input));
    Assert.True(Content.HasChanges(snapshot, input));
  }

  [Fact]
  public void Snapshot_creation_edit_and_apply_map_content_without_mutating_identity_or_entity_early()
  {
    var entity = new Brand
    {
      Id = 8,
      Name = "Unchanged entity",
      Description = "Original",
      CountryId = "US",
      Websites = [new BrandWebsite { Position = 0, Url = "https://original.example.test" }]
    };
    var input = Input(" \r\n ");
    input.CountryId = null;
    var snapshot = Content.CreateSnapshot(21, entity, input);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(8, snapshot.BrandId);
    Assert.Equal("Brand", snapshot.Name);
    Assert.Null(snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Equal(input.Websites, snapshot.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Assert.Equal("Unchanged entity", entity.Name);
    Assert.Equal("Original", entity.Description);
    Assert.Equal("US", entity.CountryId);
    Assert.Equal(["https://original.example.test"], entity.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Assert.Null(Content.CreateSnapshot(22, null, input).BrandId);

    input.Name = "Edited brand";
    input.Description = "  Preserve significant whitespace  ";
    input.Websites = ["https://reordered.example.test"];
    Content.UpdateSnapshot(snapshot, input);
    Assert.Equal(8, snapshot.BrandId);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(["https://reordered.example.test"], snapshot.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    var created = Content.CreateEntity(snapshot);
    Assert.Equal("Edited brand", created.Name);
    Assert.Equal(input.Description, created.Description);
    Assert.Null(created.CountryId);
    Assert.Equal(["https://reordered.example.test"], created.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Content.Apply(snapshot, entity);
    Content.Link(snapshot, entity);
    Assert.Equal("Edited brand", entity.Name);
    Assert.Equal(input.Description, entity.Description);
    Assert.Null(entity.CountryId);
    Assert.Equal(["https://reordered.example.test"], entity.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Assert.Equal(8, entity.Id);
    Assert.Same(entity, snapshot.Brand);
  }

  [Theory]
  [InlineData(null)]
  [InlineData("US")]
  public async Task Validation_and_approval_use_the_country_identity_and_exclude_the_existing_entity(string? countryId)
  {
    var input = Input();
    input.CountryId = countryId;
    if (countryId != null)
      countries.Setup(r => r.GetByIdAsync(countryId)).ReturnsAsync(new CountryExcerptDto { Id = countryId, Name = "Country" });
    brands.Setup(r => r.ExistsAsync(It.Is<BrandExistsParams>(p =>
      p.Name == "Brand" && p.CountryId == countryId && p.ExcludeId == 8))).ReturnsAsync(false);
    Assert.Null(await Content.ValidateAsync(input, new Brand { Id = 8 }));
    Assert.Null(await Content.ValidateCommitAsync(new BrandRevision(11) { BrandId = 8, Name = "Brand", CountryId = countryId }));
    brands.Verify(r => r.ExistsAsync(It.IsAny<BrandExistsParams>()), Times.Exactly(2));
    countries.VerifyAll();
    if (countryId == null) countries.VerifyNoOtherCalls();
  }

  [Theory]
  [InlineData("name", "Name must be provided")]
  [InlineData("country", "Country ID ZZ does not exist.")]
  [InlineData("duplicate", "Brand 'Brand' already exists.")]
  public async Task Validation_returns_the_application_error_for_invalid_content(string invalid, string expected)
  {
    var input = Input();
    input.CountryId = null;
    if (invalid == "name") input.Name = " \r\n ";
    else if (invalid == "country")
    {
      input.CountryId = "ZZ";
      countries.Setup(r => r.GetByIdAsync("ZZ")).ReturnsAsync((CountryExcerptDto?)null);
    }
    else brands.Setup(r => r.ExistsAsync(It.IsAny<BrandExistsParams>())).ReturnsAsync(true);
    Assert.Equal(expected, await Content.ValidateAsync(input, null));
    brands.VerifyAll();
    countries.VerifyAll();
  }

  [Theory]
  [InlineData("ftp://brand.example.test")]
  [InlineData("https://user:pass@brand.example.test")]
  [InlineData("https://brand.example.test/a b")]
  [InlineData("too-long")]
  [InlineData("too-many")]
  public async Task Validation_and_approval_reject_invalid_or_excess_websites(string scenario)
  {
    const string expected = "Websites must contain at most 10 absolute HTTP or HTTPS URLs, each at most 2048 characters, without credentials, whitespace or backslashes.";
    var urls = scenario switch
    {
      "too-many" => Enumerable.Range(0, 11).Select(i => $"https://site{i}.example.test").ToList(),
      "too-long" => [$"https://brand.example.test/{new string('a', 2022)}"],
      _ => [scenario]
    };
    var input = Input(websites: urls);
    input.CountryId = null;
    var snapshot = new BrandRevision(11)
    {
      BrandId = 8,
      Name = "Brand",
      Websites = urls.Select((url, position) => new BrandWebsite { Position = position, Url = url }).ToList()
    };
    Assert.Equal(expected, await Content.ValidateAsync(input, null));
    Assert.Equal(expected, await Content.ValidateCommitAsync(snapshot));
  }
}
