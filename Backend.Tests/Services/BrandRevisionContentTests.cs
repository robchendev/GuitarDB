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

  private static BrandCreateRevisionDto Input(string? description = "Original")
    => new() { Name = "Brand", Description = description, CountryId = "US", Comment = "New explanation" };

  [Theory]
  [InlineData(null, null)]
  [InlineData(null, "")]
  [InlineData("", " \r\n ")]
  [InlineData(" \t ", null)]
  [InlineData("Original", "Original")]
  public void Equivalent_descriptions_and_comment_only_edits_are_not_content_changes(string? stored, string? submitted)
  {
    var entity = new Brand { Name = "Brand", Description = stored, CountryId = "US" };
    var snapshot = new BrandRevision(11) { Name = "Brand", Description = stored, CountryId = "US" };
    Assert.False(Content.HasChanges(entity, Input(submitted)));
    Assert.False(Content.HasChanges(snapshot, Input(submitted)));
  }

  [Theory]
  [InlineData("name")]
  [InlineData("description")]
  [InlineData("country")]
  [InlineData("clear-country")]
  public void Actual_content_changes_are_detected_for_catalog_and_snapshot(string field)
  {
    var entity = new Brand { Name = "Brand", Description = "Original", CountryId = "US" };
    var snapshot = new BrandRevision(11) { Name = "Brand", Description = "Original", CountryId = "US" };
    var input = Input();
    switch (field)
    {
      case "name": input.Name = "Another brand"; break;
      case "description": input.Description = "New content"; break;
      case "country": input.CountryId = "CA"; break;
      case "clear-country": input.CountryId = null; break;
    }
    Assert.True(Content.HasChanges(entity, input));
    Assert.True(Content.HasChanges(snapshot, input));
  }

  [Fact]
  public void Snapshot_creation_edit_and_apply_map_content_without_mutating_identity_or_catalog_early()
  {
    var entity = new Brand { Id = 8, Name = "Unchanged catalog", Description = "Original", CountryId = "US" };
    var input = Input(" \r\n ");
    input.CountryId = null;
    var snapshot = Content.CreateSnapshot(21, entity, input);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(8, snapshot.BrandId);
    Assert.Equal("Brand", snapshot.Name);
    Assert.Null(snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Equal("Unchanged catalog", entity.Name);
    Assert.Equal("Original", entity.Description);
    Assert.Equal("US", entity.CountryId);
    Assert.Null(Content.CreateSnapshot(22, null, input).BrandId);

    input.Name = "Edited brand";
    input.Description = "  Preserve significant whitespace  ";
    Content.UpdateSnapshot(snapshot, input);
    Assert.Equal(8, snapshot.BrandId);
    Assert.Equal(21, snapshot.Id);
    var created = Content.CreateEntity(snapshot);
    Assert.Equal("Edited brand", created.Name);
    Assert.Equal(input.Description, created.Description);
    Assert.Null(created.CountryId);
    Content.Apply(snapshot, entity);
    Content.Link(snapshot, entity);
    Assert.Equal("Edited brand", entity.Name);
    Assert.Equal(input.Description, entity.Description);
    Assert.Null(entity.CountryId);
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
    Assert.Null(await Content.ValidateApprovalAsync(new BrandRevision(11) { BrandId = 8, Name = "Brand", CountryId = countryId }));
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
}
