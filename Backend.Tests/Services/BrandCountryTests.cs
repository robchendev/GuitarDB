using System.Security.Claims;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces;
using Backend.Interfaces.Repository;
using Backend.Services;
using Moq;

namespace Backend.Tests.Services;

public class BrandCountryTests
{
  private readonly Mock<IUnitOfWork> unitOfWork = new();
  private readonly Mock<IBrandRepository> brands = new();
  private readonly Mock<ICountryRepository> countries = new();
  private readonly Mock<IRevisionMetadataRepository> metadata = new();
  private readonly BrandService service;
  private readonly ClaimsPrincipal author = new(new ClaimsIdentity(
    [new Claim(ClaimTypes.NameIdentifier, "7")], "Test"));

  public BrandCountryTests()
  {
    unitOfWork.SetupGet(u => u.BrandRepository).Returns(brands.Object);
    unitOfWork.SetupGet(u => u.CountryRepository).Returns(countries.Object);
    unitOfWork.SetupGet(u => u.RevisionMetadataRepository).Returns(metadata.Object);
    unitOfWork.Setup(u => u.SaveAllAsync()).ReturnsAsync(true);
    countries.Setup(c => c.GetByIdAsync("us"))
      .ReturnsAsync(new CountryExcerptDto { Id = "us", Name = "United States" });
    countries.Setup(c => c.GetByIdAsync("cn"))
      .ReturnsAsync(new CountryExcerptDto { Id = "cn", Name = "China" });
    service = new BrandService(unitOfWork.Object);
  }

  [Theory]
  [InlineData("us", "United States")]
  [InlineData(null, null)]
  public async Task InitialRevisionUsesTheRequestedCountryWithoutRelyingOnNavigationFixUp(
    string? countryId, string? countryName)
  {
    var dto = CreateDto(countryId);
    var revisionMetadata = new RevisionMetadata { Id = 20, Status = RevisionStatus.Pending };
    metadata.Setup(m => m.CreateRevisionMetadataAsync(dto.Comment, 7, null)).Returns(revisionMetadata);
    brands.Setup(b => b.CreateInitialRevision(revisionMetadata, dto))
      .Returns(new BrandRevision(20) { Name = dto.Name, CountryId = countryId });

    var result = await service.CreateInitialRevisionAsync(dto, author);

    Assert.True(result.IsSuccess);
    Assert.Equal(countryId, result.Data!.Country?.Id);
    Assert.Equal(countryName, result.Data.Country?.Name);
    brands.Verify(b => b.ExistsAsync(It.Is<BrandExistsParams>(
      p => p.Name == dto.Name && p.CountryId == countryId && p.ExcludeId == null)), Times.Once);
    unitOfWork.Verify(u => u.SaveAllAsync(), Times.Exactly(2));
    if (countryId == null)
      countries.Verify(c => c.GetByIdAsync(It.IsAny<string>()), Times.Never);
  }

  [Theory]
  [InlineData("initial")]
  [InlineData("create")]
  [InlineData("edit")]
  public async Task InvalidCountryIsRejectedBeforeAnyWrite(string operation)
  {
    SetupCurrentBrandAndRevision();
    var dto = CreateDto("zz");

    var result = operation switch
    {
      "initial" => await service.CreateInitialRevisionAsync(dto, author),
      "create" => await service.CreateRevisionAsync(1, dto, author),
      _ => await service.UpdateRevisionAsync(20, dto, author)
    };

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Equal("Country ID zz does not exist.", result.Message);
    unitOfWork.Verify(u => u.SaveAllAsync(), Times.Never);
    metadata.Verify(m => m.CreateRevisionMetadataAsync(
      It.IsAny<string>(), It.IsAny<int>(), It.IsAny<int?>()), Times.Never);
    metadata.Verify(m => m.UpdateRevisionMetadataAsync(
      It.IsAny<int>(), It.IsAny<string>(), It.IsAny<int>()), Times.Never);
    brands.Verify(b => b.UpdateRevisionAsync(It.IsAny<int>(), It.IsAny<BrandCreateRevisionDto>()), Times.Never);
  }

  [Theory]
  [InlineData("cn", "China")]
  [InlineData(null, null)]
  public async Task CountryOnlyChangeCreatesRevisionAndReturnsTheSelectedOrClearedCountry(
    string? countryId, string? countryName)
  {
    SetupCurrentBrandAndRevision();
    var dto = CreateDto(countryId);
    var revisionMetadata = new RevisionMetadata
    {
      Id = 21, Status = RevisionStatus.Pending, ParentRevisionId = 19
    };
    metadata.Setup(m => m.CreateRevisionMetadataAsync(dto.Comment, 7, 19)).Returns(revisionMetadata);
    brands.Setup(b => b.CreateRevision(1, revisionMetadata, dto))
      .Returns(new BrandRevision(21) { Name = dto.Name, BrandId = 1, CountryId = countryId });

    var result = await service.CreateRevisionAsync(1, dto, author);

    Assert.True(result.IsSuccess);
    Assert.Equal(1, result.Data!.BrandId);
    Assert.Equal(19, result.Data.ParentRevisionId);
    Assert.Equal(countryId, result.Data.Country?.Id);
    Assert.Equal(countryName, result.Data.Country?.Name);
    brands.Verify(b => b.ExistsAsync(It.Is<BrandExistsParams>(
      p => p.Name == dto.Name && p.CountryId == countryId && p.ExcludeId == 1)), Times.Once);
    brands.Verify(b => b.CreateRevision(1, revisionMetadata, dto), Times.Once);
  }

  [Fact]
  public async Task UnchangedCountryDoesNotCreateAnotherRevision()
  {
    SetupCurrentBrandAndRevision();

    var result = await service.CreateRevisionAsync(1, CreateDto("us"), author);

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Contains("No changes detected", result.Message);
    unitOfWork.Verify(u => u.SaveAllAsync(), Times.Never);
  }

  [Theory]
  [InlineData("cn", "China")]
  [InlineData(null, null)]
  public async Task CountryOnlyEditReturnsTheSelectedOrClearedCountry(string? countryId, string? countryName)
  {
    SetupCurrentBrandAndRevision();
    var dto = CreateDto(countryId);
    var revisionMetadata = new RevisionMetadata { Id = 20, Status = RevisionStatus.Pending };
    brands.Setup(b => b.UpdateRevisionAsync(20, dto))
      .ReturnsAsync(new BrandRevision(20)
      {
        Name = dto.Name, BrandId = 1, CountryId = countryId, RevisionMetadata = revisionMetadata
      });
    metadata.Setup(m => m.UpdateRevisionMetadataAsync(20, dto.Comment, 7)).ReturnsAsync(revisionMetadata);

    var result = await service.UpdateRevisionAsync(20, dto, author);

    Assert.True(result.IsSuccess);
    Assert.Equal(countryId, result.Data!.Country?.Id);
    Assert.Equal(countryName, result.Data.Country?.Name);
    brands.Verify(b => b.ExistsAsync(It.Is<BrandExistsParams>(
      p => p.CountryId == countryId && p.ExcludeId == 1)), Times.Once);
    brands.Verify(b => b.UpdateRevisionAsync(20, dto), Times.Once);
    unitOfWork.Verify(u => u.SaveAllAsync(), Times.Once);
  }

  [Theory]
  [InlineData("initial")]
  [InlineData("create")]
  [InlineData("edit")]
  public async Task ExistingDuplicateResponseUsesTheRequestedCountryAndDoesNotSave(string operation)
  {
    SetupCurrentBrandAndRevision();
    brands.Setup(b => b.ExistsAsync(It.Is<BrandExistsParams>(p => p.CountryId == "cn"))).ReturnsAsync(true);
    var dto = CreateDto("cn");

    var result = operation switch
    {
      "initial" => await service.CreateInitialRevisionAsync(dto, author),
      "create" => await service.CreateRevisionAsync(1, dto, author),
      _ => await service.UpdateRevisionAsync(20, dto, author)
    };

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Contains("already exists", result.Message);
    unitOfWork.Verify(u => u.SaveAllAsync(), Times.Never);
  }

  private void SetupCurrentBrandAndRevision()
  {
    brands.Setup(b => b.GetByIdAsync(1)).ReturnsAsync(new BrandDto
    {
      Id = 1,
      Name = "Brand",
      Country = new CountryExcerptDto { Id = "us", Name = "United States" }
    });
    brands.Setup(b => b.GetLatestRevisionVersionAsync(1))
      .ReturnsAsync(new RevisionMetadataVersioningDto { Id = 19, Version = 1 });
    brands.Setup(b => b.GetRevisionSnapshotAsync(20, false, 7)).ReturnsAsync(new BrandRevisionSnapshotDto
    {
      Id = 20,
      BrandId = 1,
      Name = "Brand",
      Status = RevisionStatus.Pending.ToString(),
      CreatedById = 7,
      Country = new CountryExcerptDto { Id = "us", Name = "United States" }
    });
  }

  private static BrandCreateRevisionDto CreateDto(string? countryId) =>
    new() { Name = "Brand", Comment = "Update country", CountryId = countryId };
}
