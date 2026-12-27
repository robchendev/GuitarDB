using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Moq;
using System.Text.Json;

namespace Backend.Tests.Services;

public sealed class GuitarRevisionContentTests : IDisposable
{
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);
  private readonly Mock<IGuitarRepository> guitars = new(MockBehavior.Strict);
  private readonly Mock<IBrandRepository> brands = new(MockBehavior.Strict);
  private readonly Mock<ILuthierRepository> luthiers = new(MockBehavior.Strict);
  private readonly Mock<ICountryRepository> countries = new(MockBehavior.Strict);
  private GuitarRevisionContent Content => new(context, guitars.Object, brands.Object, luthiers.Object, countries.Object,
    Mock.Of<IPickupRepository>());

  public void Dispose() => context.Dispose();

  private static AcousticGuitarCreateRevisionDto Input(string? description = "Original")
    => new() { Name = "Model", Description = description, CountryId = "US", LuthierId = 4, Comment = "New explanation" };

  [Theory]
  [InlineData("""{"name":"Missing guitar type","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":0,"name":"Unsupported type","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":3,"topMaterialId":1,"name":"Invalid specification","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":1,"guitarType":3,"name":"Duplicate type","comment":"Invalid"}""")]
  public void Invalid_discriminated_inputs_are_json_validation_errors(string json)
    => Assert.Throws<JsonException>(() => JsonSerializer.Deserialize<GuitarCreateRevisionDto>(json,
      new JsonSerializerOptions(JsonSerializerDefaults.Web)));

  [Theory]
  [InlineData(GuitarType.Acoustic)]
  [InlineData(GuitarType.Classical)]
  [InlineData(GuitarType.SolidBodyElectric)]
  [InlineData(GuitarType.HollowOrSemiHollowElectric)]
  public void Common_materials_and_electronics_round_trip_through_typed_inputs_snapshots_and_live_content(GuitarType type)
  {
    var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
    var json = $$"""{"name":"Shared specifications","comment":"Document shared specifications","bridgeMaterialId":4,"saddleMaterialId":5,"supportsCoilSplitting":true,"supportsCoilTapping":false,"guitarType":{{(int)type}}}""";
    var input = JsonSerializer.Deserialize<GuitarCreateRevisionDto>(json, options)!;
    var snapshot = Content.CreateSnapshot(11, null, input);
    var live = Content.CreateEntity(snapshot);
    Assert.Equal(4, live.BridgeMaterialId);
    Assert.Equal(5, live.SaddleMaterialId);
    Assert.True(live.SupportsCoilSplitting);
    Assert.False(live.SupportsCoilTapping);
    var serialized = JsonSerializer.Serialize(input, options);
    var restored = JsonSerializer.Deserialize<GuitarCreateRevisionDto>(serialized, options)!;
    Assert.False(Content.HasChanges(live, restored));
    Assert.False(Content.HasChanges(snapshot, restored));
  }

  [Theory]
  [InlineData(null, " \r\n\t ")]
  [InlineData(" \r\n\t ", null)]
  [InlineData("Original", "Original")]
  public void Equivalent_descriptions_are_not_content_changes(string? stored, string? submitted)
  {
    var entity = new Guitar { GuitarType = GuitarType.Acoustic, Name = "Model", Description = stored, CountryId = "US", LuthierId = 4 };
    var snapshot = new AcousticGuitarRevision(11) { Name = "Model", Description = stored, CountryId = "US", LuthierId = 4 };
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
  [InlineData("brand")]
  [InlineData("clear-brand")]
  public void Actual_content_and_relationship_changes_are_detected_for_entity_and_snapshot(string field)
  {
    var entity = new Guitar { GuitarType = GuitarType.Acoustic, Name = "Model", Description = "Original", CountryId = "US", LuthierId = 4 };
    var snapshot = new AcousticGuitarRevision(11) { Name = "Model", Description = "Original", CountryId = "US", LuthierId = 4 };
    var input = Input();
    entity.BrandId = snapshot.BrandId = input.BrandId = 3;
    switch (field)
    {
      case "name": input.Name = "Another model"; break;
      case "description": input.Description = "New content"; break;
      case "country": input.CountryId = "CA"; break;
      case "clear-country": input.CountryId = null; break;
      case "luthier": input.LuthierId = 5; break;
      case "clear-luthier": input.LuthierId = null; break;
      case "brand": input.BrandId = 5; break;
      case "clear-brand": input.BrandId = null; break;
    }
    Assert.True(Content.HasChanges(entity, input));
    Assert.True(Content.HasChanges(snapshot, input));
  }

  [Fact]
  public void Snapshot_mapping_captures_the_proposed_brand_without_mutating_the_entity()
  {
    var entity = new Guitar { GuitarType = GuitarType.Acoustic, Id = 8, Name = "Unchanged entity", Description = "Original", BrandId = 3, CountryId = "US", LuthierId = 4 };
    var input = Input(" \r\n ");
    input.Name = "Edited model";
    input.BrandId = 5;
    input.CountryId = null;
    var snapshot = Content.CreateSnapshot(21, entity, input);
    Assert.Equal(21, snapshot.Id);
    Assert.Equal(8, snapshot.GuitarId);
    Assert.Equal(5, snapshot.BrandId);
    Assert.Equal("Edited model", snapshot.Name);
    Assert.Null(snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Equal(4, snapshot.LuthierId);
    Assert.Equal("Unchanged entity", entity.Name);
    Assert.Equal("Original", entity.Description);
    Assert.Equal("US", entity.CountryId);
    Assert.Equal(3, entity.BrandId);

    var initial = Content.CreateSnapshot(22, null, input);
    Assert.Null(initial.GuitarId);
    Assert.Equal(5, initial.BrandId);
    var created = Content.CreateEntity(snapshot);
    Assert.Equal("Edited model", created.Name);
    Assert.Equal(5, created.BrandId);
    Assert.Null(created.Description);
    Assert.Null(created.CountryId);
    Assert.Equal(4, created.LuthierId);
  }

  [Theory]
  [InlineData(5)]
  [InlineData(null)]
  public void Editing_and_applying_content_update_brand_specifications_and_materials(int? brandId)
  {
    var snapshot = new AcousticGuitarRevision(11) { GuitarId = 8, BrandId = 3, NumberOfStrings = 6, TopMaterialId = 6 };
    var input = Input("  Preserve significant whitespace  ");
    input.CountryId = null;
    input.LuthierId = null;
    input.BrandId = brandId;
    input.NumberOfStrings = 8;
    input.NumberOfFrets = 0;
    input.ScaleLength = 650.123m;
    input.IsLeftHanded = false;
    input.TopMaterialId = 8;
    Content.UpdateSnapshot(snapshot, input);
    Assert.Equal("Model", snapshot.Name);
    Assert.Equal("Preserve significant whitespace", snapshot.Description);
    Assert.Null(snapshot.CountryId);
    Assert.Null(snapshot.LuthierId);
    Assert.Equal(8, snapshot.GuitarId);
    Assert.Equal(brandId, snapshot.BrandId);
    Assert.Equal(8, snapshot.NumberOfStrings);
    Assert.Equal(0, snapshot.NumberOfFrets);
    Assert.Equal(650.123m, snapshot.ScaleLength);
    Assert.False(snapshot.IsLeftHanded);
    Assert.Equal(8, snapshot.TopMaterialId);
    var target = new Guitar { GuitarType = GuitarType.Acoustic, Id = 8, BrandId = 9, NumberOfStrings = 7, TopMaterialId = 7, CountryId = "US", LuthierId = 4 };
    Content.Apply(snapshot, target);
    Content.Link(snapshot, target);
    Assert.Equal("Model", target.Name);
    Assert.Equal("Preserve significant whitespace", target.Description);
    Assert.Null(target.CountryId);
    Assert.Null(target.LuthierId);
    Assert.Equal(brandId, target.BrandId);
    Assert.Equal(8, target.NumberOfStrings);
    Assert.Equal(0, target.NumberOfFrets);
    Assert.Equal(650.123m, target.ScaleLength);
    Assert.False(target.IsLeftHanded);
    Assert.Equal(8, target.TopMaterialId);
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
    input.BrandId = brandId;
    if (brandId != null) brands.Setup(r => r.ExistsByIdAsync(brandId.Value)).ReturnsAsync(true);
    if (countryId != null)
      countries.Setup(r => r.GetByIdAsync(countryId)).ReturnsAsync(new CountryExcerptDto { Id = countryId, Name = "Country" });
    guitars.Setup(r => r.ExistsAsync(It.Is<GuitarExistsParams>(p =>
      p.Name == input.Name && p.BrandId == brandId && p.LuthierId == 4 && p.ExcludeId == 8))).ReturnsAsync(false);
    luthiers.Setup(r => r.ExistsByIdAsync(4)).ReturnsAsync(true);
    Assert.Null(await Content.ValidateAsync(input, new Guitar { GuitarType = GuitarType.Acoustic, Id = 8, BrandId = 99 }));
    Assert.Null(await Content.ValidateCommitAsync(new AcousticGuitarRevision(11)
    {
      GuitarId = 8,
      Name = input.Name,
      CountryId = countryId,
      BrandId = brandId,
      LuthierId = 4
    }));
    guitars.VerifyAll();
    luthiers.VerifyAll();
    countries.VerifyAll();
    brands.VerifyAll();
    if (countryId == null) countries.VerifyNoOtherCalls();
  }

  [Theory]
  [InlineData("name", "Name must be provided")]
  [InlineData("country", "Country ID ZZ does not exist.")]
  [InlineData("duplicate", "Guitar 'Model' already exists.")]
  [InlineData("luthier", "Luthier ID 4 does not exist.")]
  [InlineData("brand", "Brand ID 5 does not exist.")]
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
    else if (invalid == "brand")
    {
      input.BrandId = 5;
      brands.Setup(r => r.ExistsByIdAsync(5)).ReturnsAsync(false);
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
