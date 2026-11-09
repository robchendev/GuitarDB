using Backend.DTOs;
using Backend.Entities.Revision;
using Backend.Repository;
using Backend.Tests.Data;

namespace Backend.Tests.Repository;

public class BrandCountryMappingTests
{
  [Theory]
  [InlineData("us")]
  [InlineData(null)]
  public void InitialRevisionAndApprovedCreationCopyTheActualCountryForeignKey(string? countryId)
  {
    using var context = DataContextModelTests.CreateContext();
    var repository = new BrandRepository(context);
    var metadata = new RevisionMetadata { Id = 1 };
    context.Attach(metadata);
    var dto = new BrandCreateRevisionDto { Name = "Brand", Comment = "Create", CountryId = countryId };

    var revision = repository.CreateInitialRevision(metadata, dto);
    var brand = repository.Create(revision);
    context.ChangeTracker.DetectChanges();

    Assert.Equal(countryId, revision.CountryId);
    Assert.Equal(countryId, brand.CountryId);
    Assert.Same(brand, revision.Brand);
    Assert.Contains(revision, brand.Revisions);
  }

  [Theory]
  [InlineData("cn")]
  [InlineData(null)]
  public void LaterRevisionCopiesCountryRatherThanSilentlyDroppingIt(string? countryId)
  {
    using var context = DataContextModelTests.CreateContext();
    var repository = new BrandRepository(context);
    var metadata = new RevisionMetadata { Id = 2 };
    context.Attach(metadata);
    var dto = new BrandCreateRevisionDto { Name = "Brand", Comment = "Edit", CountryId = countryId };

    var revision = repository.CreateRevision(7, metadata, dto);

    Assert.Equal(7, revision.BrandId);
    Assert.Equal(countryId, revision.CountryId);
    Assert.Same(metadata, revision.RevisionMetadata);
  }
}
