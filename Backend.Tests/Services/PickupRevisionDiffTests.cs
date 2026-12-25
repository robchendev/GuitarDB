using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Backend.Services;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace Backend.Tests.Services;

public sealed class PickupRevisionDiffTests : IDisposable
{
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);

  public void Dispose() => context.Dispose();

  [Fact]
  public async Task Reordering_the_same_technologies_returns_the_complete_before_and_after_sequences()
  {
    var older = new PickupRevisionSnapshotDto
    {
      Id = 11,
      PickupId = 7,
      Name = "Combined pickup",
      Status = nameof(RevisionStatus.Committed),
      Version = 1,
      SensingTechnologies = [PickupSensingTechnology.Piezo, PickupSensingTechnology.Microphone]
    };
    var newer = new PickupRevisionSnapshotDto
    {
      Id = 12,
      PickupId = 7,
      Name = older.Name,
      Status = nameof(RevisionStatus.Committed),
      Version = 2,
      ParentRevisionId = older.Id,
      SensingTechnologies = [PickupSensingTechnology.Microphone, PickupSensingTechnology.Piezo],
      PowerRequirement = PickupPowerRequirement.Active
    };
    var repository = new Mock<IPickupRepository>(MockBehavior.Strict);
    repository.Setup(r => r.GetRevisionSnapshotAsync(11, 42)).ReturnsAsync(older);
    repository.Setup(r => r.GetRevisionSnapshotAsync(12, 42)).ReturnsAsync(newer);
    var content = new PickupRevisionContent(context, repository.Object, Mock.Of<IBrandRepository>());
    var service = new PickupService(repository.Object, context, Mock.Of<IRevisionService>(), content,
      NullLogger<PickupService>.Instance);

    var result = await service.GetRevisionDiffAsync(12, 11, 7, new RevisionActor(42, false));

    Assert.True(result.IsSuccess, result.Message);
    var changes = Assert.IsType<RevisionDiffDto>(result.Data).Changes;
    Assert.Equal(older.SensingTechnologies,
      Assert.IsType<PickupSensingTechnology[]>(changes["sensingTechnologies"].Old));
    Assert.Equal(newer.SensingTechnologies,
      Assert.IsType<PickupSensingTechnology[]>(changes["sensingTechnologies"].New));
    Assert.Null(changes["powerRequirement"].Old);
    Assert.Equal(PickupPowerRequirement.Active, changes["powerRequirement"].New);
  }
}
