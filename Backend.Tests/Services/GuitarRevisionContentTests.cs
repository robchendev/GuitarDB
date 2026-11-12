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

public sealed class GuitarRevisionContentTests : IDisposable
{
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);
  private readonly Mock<IGuitarRepository> guitars = new(MockBehavior.Strict);
  private readonly Mock<ILuthierRepository> luthiers = new(MockBehavior.Strict);
  private readonly Mock<ICountryRepository> countries = new(MockBehavior.Strict);
  private GuitarRevisionContent Content => new(context, guitars.Object, luthiers.Object, countries.Object);

  public void Dispose() => context.Dispose();

  private static GuitarCreateRevisionDto Input(string? description = "Original")
    => new() { Name = "Model", Description = description, CountryId = "US", LuthierId = 4, Comment = "New explanation" };

  [Theory]
  [InlineData(null, null)]
  [InlineData(null, "")]
  [InlineData("", " \r\n ")]
  [InlineData(" \t ", null)]
  [InlineData("Original", "Original")]
  public void Equivalent_descriptions_and_comment_only_edits_are_not_content_changes(string? stored, string? submitted)
  {
    var entity = new Guitar { Name = "Model", Description = stored, CountryId = "US", LuthierId = 4 };
    var snapshot = new GuitarRevision(11) { Name = "Model", Description = stored, CountryId = "US", LuthierId = 4 };
    Assert.False(Content.HasChanges(entity, Input(submitted)));
    Assert.False(Content.HasChanges(snapshot, Input(submitted)));
  }

  [Theory]
  [InlineData("name")]
  [InlineData("description")]
  [InlineData("country")]
  [InlineData("clear-country")]
  [InlineData("luthier")]
  [InlineData("clear-luthier")]
  public void Actual_content_and_relationship_changes_are_detected_for_catalog_and_snapshot(string field)
  {
    var entity = new Guitar { Name = "Model", Description = "Original", CountryId = "US", LuthierId = 4 };
    var snapshot = new GuitarRevision(11) { Name = "Model", Description = "Original", CountryId = "US", LuthierId = 4 };
    var input = Input();
    switch (field)
    {
      case "name": input.Name = "Another model"; break;
      case "description": input.Description = "New content"; break;
      case "country": input.CountryId = "CA"; break;
      case "clear-country": input.CountryId = null; break;
      case "luthier": input.LuthierId = 5; break;
      case "clear-luthier": input.LuthierId = null; break;
    }
    Assert.True(Content.HasChanges(entity, input));
    Assert.True(Content.HasChanges(snapshot, input));
  }

  [Fact]
  public void Snapshot_mapping_preserves_identity_and_brand_without_mutating_the_catalog()
  {
    var entity = new Guitar { Id = 8, Name = "Unchanged catalog", Description = "Original", BrandId = 3, CountryId = "US", LuthierId = 4 };
    var input = Input(" \r\n ");
    input.Name = "Edited model";
    input.CountryId = null;
    var snapshot = Content.CreateSnapshot(21, entity, input);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(8, snapshot.GuitarId);
    Assert.Equal(3, snapshot.BrandId);
    Assert.Equal("Edited model", snapshot.Name);
    Assert.Null(snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Equal(4, snapshot.LuthierId);
    Assert.Equal("Unchanged catalog", entity.Name);
    Assert.Equal("Original", entity.Description);
    Assert.Equal("US", entity.CountryId);

    var initial = Content.CreateSnapshot(22, null, input);
    Assert.Null(initial.GuitarId);
    Assert.Null(initial.BrandId);
    var created = Content.CreateEntity(snapshot);
    Assert.Equal("Edited model", created.Name);
    Assert.Equal(3, created.BrandId);
    Assert.Null(created.Description);
    Assert.Null(created.CountryId);
    Assert.Equal(4, created.LuthierId);
  }

  [Fact]
  public void Editing_and_applying_content_preserve_brand_and_uneditable_construction_fields()
  {
    var snapshot = new GuitarRevision(11) { GuitarId = 8, BrandId = 3, NumberOfStrings = 6 };
    var input = Input("  Preserve significant whitespace  ");
    input.CountryId = null;
    input.LuthierId = null;
    Content.UpdateSnapshot(snapshot, input);
    Assert.Equal("Model", snapshot.Name);
    Assert.Equal(input.Description, snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Null(snapshot.LuthierId);
    Assert.Equal(8, snapshot.GuitarId);
    Assert.Equal(3, snapshot.BrandId);
    Assert.Equal(6, snapshot.NumberOfStrings);
    var target = new Guitar { Id = 8, BrandId = 9, NumberOfStrings = 7, CountryId = "US", LuthierId = 4 };
    Content.Apply(snapshot, target);
    Content.Link(snapshot, target);
    Assert.Equal("Model", target.Name);
    Assert.Equal(input.Description, target.Description);
    Assert.Null(target.CountryId);
    Assert.Null(target.LuthierId);
    Assert.Equal(9, target.BrandId);
    Assert.Equal(7, target.NumberOfStrings);
    Assert.Same(target, snapshot.Guitar);
  }

  [Theory]
  [InlineData(null, null)]
  [InlineData("US", null)]
  [InlineData("US", 3)]
  public async Task Validation_uses_brand_or_luthier_identity_excludes_current_entity_and_allows_optional_country(string? countryId, int? brandId)
  {
    var input = Input();
    input.CountryId = countryId;
    if (countryId != null)
      countries.Setup(r => r.GetByIdAsync(countryId)).ReturnsAsync(new CountryExcerptDto { Id = countryId, Name = "Country" });
    guitars.Setup(r => r.ExistsAsync(It.Is<GuitarExistsParams>(p =>
      p.Name == input.Name && p.BrandId == brandId && p.LuthierId == 4 && p.ExcludeId == 8))).ReturnsAsync(false);
    luthiers.Setup(r => r.ExistsByIdAsync(4)).ReturnsAsync(true);
    Assert.Null(await Content.ValidateAsync(input, new Guitar { Id = 8, BrandId = brandId }));
    guitars.VerifyAll();
    luthiers.VerifyAll();
    countries.VerifyAll();
    if (countryId == null) countries.VerifyNoOtherCalls();
  }

  [Theory]
  [InlineData("name", "Name must be provided")]
  [InlineData("country", "Country ID ZZ does not exist.")]
  [InlineData("duplicate", "Guitar 'Model' already exists.")]
  [InlineData("luthier", "Luthier ID 4 does not exist.")]
  public async Task Validation_returns_the_application_error_before_a_snapshot_can_be_created(string invalid, string expected)
  {
    var input = Input();
    input.CountryId = null;
    if (invalid == "name") input.Name = " \r\n ";
    else if (invalid == "country")
    {
      input.CountryId = "ZZ";
      countries.Setup(r => r.GetByIdAsync("ZZ")).ReturnsAsync((CountryExcerptDto?)null);
    }
    else
    {
      guitars.Setup(r => r.ExistsAsync(It.IsAny<GuitarExistsParams>())).ReturnsAsync(invalid == "duplicate");
      if (invalid == "luthier") luthiers.Setup(r => r.ExistsByIdAsync(4)).ReturnsAsync(false);
    }
    Assert.Equal(expected, await Content.ValidateAsync(input, null));
    guitars.VerifyAll();
    luthiers.VerifyAll();
    countries.VerifyAll();
  }
}
