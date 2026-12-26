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

public sealed class LuthierRevisionContentTests : IDisposable
{
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);
  private readonly Mock<ILuthierRepository> luthiers = new(MockBehavior.Strict);
  private readonly Mock<ICountryRepository> countries = new(MockBehavior.Strict);
  private LuthierRevisionContent Content => new(context, luthiers.Object, countries.Object);
  public void Dispose() => context.Dispose();

  private static LuthierCreateRevisionDto Input(string? description = "Original", List<string>? websites = null)
    => new()
    {
      Name = "Maker",
      Description = description,
      CountryId = "US",
      Websites = websites ?? ["https://maker.example.test", "https://gallery.maker.example.test"],
      Comment = "New explanation"
    };

  [Theory]
  [InlineData(null, " \r\n\t ")]
  [InlineData(" \r\n\t ", null)]
  [InlineData("Original", "Original")]
  public void Equivalent_descriptions_are_not_content_changes(string? stored, string? submitted)
  {
    var entity = new Luthier
    {
      Name = "Maker",
      Description = stored,
      CountryId = "US",
      Websites =
      [
        new LuthierWebsite { Position = 0, Url = "https://maker.example.test" },
        new LuthierWebsite { Position = 1, Url = "https://gallery.maker.example.test" }
      ]
    };
    var snapshot = new LuthierRevision(11)
    {
      Name = "Maker",
      Description = stored,
      CountryId = "US",
      Websites =
      [
        new LuthierWebsite { Position = 0, Url = "https://maker.example.test" },
        new LuthierWebsite { Position = 1, Url = "https://gallery.maker.example.test" }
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
    var entity = new Luthier
    {
      Name = "Maker",
      Description = "Original",
      CountryId = "US",
      Websites =
      [
        new LuthierWebsite { Position = 0, Url = "https://maker.example.test" },
        new LuthierWebsite { Position = 1, Url = "https://gallery.maker.example.test" }
      ]
    };
    var snapshot = new LuthierRevision(11)
    {
      Name = "Maker",
      Description = "Original",
      CountryId = "US",
      Websites =
      [
        new LuthierWebsite { Position = 0, Url = "https://maker.example.test" },
        new LuthierWebsite { Position = 1, Url = "https://gallery.maker.example.test" }
      ]
    };
    var input = Input();
    switch (field)
    {
      case "name": input.Name = "Another maker"; break;
      case "description": input.Description = "New content"; break;
      case "country": input.CountryId = "CA"; break;
      case "clear-country": input.CountryId = null; break;
      case "websites": input.Websites = ["https://maker.example.test"]; break;
      case "reorder-websites": input.Websites = ["https://gallery.maker.example.test", "https://maker.example.test"]; break;
    }
    Assert.True(Content.HasChanges(entity, input));
    Assert.True(Content.HasChanges(snapshot, input));
  }

  [Fact]
  public void Snapshot_creation_edit_and_apply_map_content_without_mutating_identity_or_entity_early()
  {
    var entity = new Luthier
    {
      Id = 8,
      Name = "Unchanged entity",
      Description = "Original",
      CountryId = "US",
      Websites = [new LuthierWebsite { Position = 0, Url = "https://original.example.test" }]
    };
    var input = Input(" \r\n ");
    input.CountryId = null;
    var snapshot = Content.CreateSnapshot(21, entity, input);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(8, snapshot.LuthierId);
    Assert.Equal("Maker", snapshot.Name);
    Assert.Null(snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Equal(input.Websites, snapshot.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Assert.Equal("Unchanged entity", entity.Name);
    Assert.Equal("Original", entity.Description);
    Assert.Equal("US", entity.CountryId);
    Assert.Equal(["https://original.example.test"], entity.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Assert.Null(Content.CreateSnapshot(22, null, input).LuthierId);

    input.Name = "Edited maker";
    input.Description = "  Preserve significant whitespace  ";
    input.Websites = ["https://reordered.example.test"];
    Content.UpdateSnapshot(snapshot, input);
    Assert.Equal(8, snapshot.LuthierId);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(["https://reordered.example.test"], snapshot.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    var created = Content.CreateEntity(snapshot);
    Assert.Equal("Edited maker", created.Name);
    Assert.Equal(input.Description, created.Description);
    Assert.Null(created.CountryId);
    Assert.Equal(["https://reordered.example.test"], created.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Content.Apply(snapshot, entity);
    Content.Link(snapshot, entity);
    Assert.Equal("Edited maker", entity.Name);
    Assert.Equal(input.Description, entity.Description);
    Assert.Null(entity.CountryId);
    Assert.Equal(["https://reordered.example.test"], entity.Websites.OrderBy(w => w.Position).Select(w => w.Url));
    Assert.Equal(8, entity.Id);
    Assert.Same(entity, snapshot.Luthier);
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
    luthiers.Setup(r => r.ExistsAsync(It.Is<LuthierExistsParams>(p =>
      p.Name == "Maker" && p.CountryId == countryId && p.ExcludeId == 8))).ReturnsAsync(false);
    Assert.Null(await Content.ValidateAsync(input, new Luthier { Id = 8 }));
    Assert.Null(await Content.ValidateCommitAsync(new LuthierRevision(11) { LuthierId = 8, Name = "Maker", CountryId = countryId }));
    luthiers.Verify(r => r.ExistsAsync(It.IsAny<LuthierExistsParams>()), Times.Exactly(2));
    countries.VerifyAll();
    if (countryId == null) countries.VerifyNoOtherCalls();
  }

  [Theory]
  [InlineData("name", "Name must be provided")]
  [InlineData("country", "Country ID ZZ does not exist.")]
  [InlineData("duplicate", "Luthier 'Maker' already exists.")]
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
    else luthiers.Setup(r => r.ExistsAsync(It.IsAny<LuthierExistsParams>())).ReturnsAsync(true);
    Assert.Equal(expected, await Content.ValidateAsync(input, null));
    luthiers.VerifyAll();
    countries.VerifyAll();
  }

  [Theory]
  [InlineData("ftp://maker.example.test")]
  [InlineData("https://user:pass@maker.example.test")]
  [InlineData("https://maker.example.test/a b")]
  [InlineData("too-long")]
  [InlineData("too-many")]
  public async Task Validation_and_approval_reject_invalid_or_excess_websites(string scenario)
  {
    const string expected = "Websites must contain at most 10 absolute HTTP or HTTPS URLs, each at most 2048 characters, without credentials, whitespace or backslashes.";
    var urls = scenario switch
    {
      "too-many" => Enumerable.Range(0, 11).Select(i => $"https://site{i}.example.test").ToList(),
      "too-long" => [$"https://maker.example.test/{new string('a', 2022)}"],
      _ => [scenario]
    };
    var input = Input(websites: urls);
    input.CountryId = null;
    var snapshot = new LuthierRevision(11)
    {
      LuthierId = 8,
      Name = "Maker",
      Websites = urls.Select((url, position) => new LuthierWebsite { Position = position, Url = url }).ToList()
    };
    Assert.Equal(expected, await Content.ValidateAsync(input, null));
    Assert.Equal(expected, await Content.ValidateCommitAsync(snapshot));
  }
}
