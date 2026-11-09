using System.Security.Claims;
using Backend.Common;
using Backend.DTOs;
using Backend.Interfaces;
using Backend.Interfaces.Repository;
using Backend.Services;
using Moq;

namespace Backend.Tests.Services;

public class CountryDiffTests
{
  [Theory]
  [InlineData("Brand", "us", "cn")]
  [InlineData("Brand", "us", null)]
  [InlineData("Brand", null, "cn")]
  [InlineData("Luthier", "us", "cn")]
  [InlineData("Luthier", "us", null)]
  [InlineData("Luthier", null, "cn")]
  [InlineData("Guitar", "us", "cn")]
  [InlineData("Guitar", "us", null)]
  [InlineData("Guitar", null, "cn")]
  public async Task RevisionDiffContainsTheActualCountryChange(string entity, string? oldId, string? newId)
  {
    var result = await GetDiffAsync(entity, oldId, newId);

    Assert.True(result.IsSuccess);
    Assert.Equal(7, result.Data!.EntityId);
    Assert.Equal(6, result.Data.Changes.Count);
    var change = result.Data.Changes["country"];
    Assert.Equal(oldId, (change.Old as CountryExcerptDto)?.Id);
    Assert.Equal(newId, (change.New as CountryExcerptDto)?.Id);
    if (newId != null)
      Assert.Equal(newId + " name", Assert.IsType<CountryExcerptDto>(change.New).Name);
  }

  [Theory]
  [InlineData("Brand")]
  [InlineData("Luthier")]
  [InlineData("Guitar")]
  public async Task EqualCountryIdsDoNotProduceSpuriousCountryChanges(string entity)
  {
    var result = await GetDiffAsync(entity, "us", "us");

    Assert.True(result.IsSuccess);
    Assert.Equal(7, result.Data!.EntityId);
    Assert.Equal(5, result.Data.Changes.Count);
    Assert.Equal(10, result.Data.Changes["id"].Old);
    Assert.Equal(11, result.Data.Changes["id"].New);
  }

  private static async Task<ServiceResult<RevisionDiffDto>> GetDiffAsync(string entity, string? oldId, string? newId)
  {
    var unitOfWork = new Mock<IUnitOfWork>();
    var author = new ClaimsPrincipal(new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, "1")], "Test"));
    var oldCountry = oldId == null ? null : new CountryExcerptDto { Id = oldId, Name = oldId + " name" };
    var newCountry = newId == null ? null : new CountryExcerptDto { Id = newId, Name = newId + " name" };
    var created = DateTime.UtcNow;

    if (entity == "Brand")
    {
      var repository = new Mock<IBrandRepository>();
      unitOfWork.SetupGet(u => u.BrandRepository).Returns(repository.Object);
      repository.Setup(r => r.GetRevisionSnapshotAsync(10, false, 1)).ReturnsAsync(
        new BrandRevisionSnapshotDto { Id = 10, BrandId = 7, Name = "Brand", Country = oldCountry, CreatedAt = created });
      repository.Setup(r => r.GetRevisionSnapshotAsync(11, false, 1)).ReturnsAsync(
        new BrandRevisionSnapshotDto { Id = 11, BrandId = 7, Name = "Brand", Country = newCountry, CreatedAt = created.AddSeconds(1) });
      return await new BrandService(unitOfWork.Object).GetRevisionDiffAsync(10, 11, 7, author);
    }

    if (entity == "Luthier")
    {
      var repository = new Mock<ILuthierRepository>();
      unitOfWork.SetupGet(u => u.LuthierRepository).Returns(repository.Object);
      repository.Setup(r => r.GetRevisionSnapshotAsync(10, false, 1)).ReturnsAsync(
        new LuthierRevisionSnapshotDto { Id = 10, LuthierId = 7, Name = "Luthier", Country = oldCountry, CreatedAt = created });
      repository.Setup(r => r.GetRevisionSnapshotAsync(11, false, 1)).ReturnsAsync(
        new LuthierRevisionSnapshotDto { Id = 11, LuthierId = 7, Name = "Luthier", Country = newCountry, CreatedAt = created.AddSeconds(1) });
      return await new LuthierService(unitOfWork.Object).GetRevisionDiffAsync(10, 11, 7, author);
    }

    var guitars = new Mock<IGuitarRepository>();
    unitOfWork.SetupGet(u => u.GuitarRepository).Returns(guitars.Object);
    guitars.Setup(r => r.GetRevisionSnapshotAsync(10, false, 1)).ReturnsAsync(
      new GuitarRevisionSnapshotDto { Id = 10, GuitarId = 7, Name = "Guitar", Country = oldCountry, CreatedAt = created });
    guitars.Setup(r => r.GetRevisionSnapshotAsync(11, false, 1)).ReturnsAsync(
      new GuitarRevisionSnapshotDto { Id = 11, GuitarId = 7, Name = "Guitar", Country = newCountry, CreatedAt = created.AddSeconds(1) });
    return await new GuitarService(unitOfWork.Object).GetRevisionDiffAsync(10, 11, 7, author);
  }
}
