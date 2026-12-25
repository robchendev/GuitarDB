using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Moq;

namespace Backend.Tests.Services;

public sealed class PickupRevisionContentTests : IDisposable
{
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);
  private readonly Mock<IPickupRepository> pickups = new(MockBehavior.Strict);
  private readonly Mock<IBrandRepository> brands = new(MockBehavior.Strict);
  private PickupRevisionContent Content => new(context, pickups.Object, brands.Object);

  public void Dispose() => context.Dispose();

  private static PickupCreateRevisionDto Input(PickupSensingTechnology[]? technologies)
    => new() { Name = "Combined pickup", SensingTechnologies = technologies, Comment = "Specify the pickup" };

  [Theory]
  [InlineData("empty")]
  [InlineData("duplicate")]
  [InlineData("undefined")]
  [InlineData("nonmagnetic-construction")]
  [InlineData("unknown-construction")]
  [InlineData("undefined-construction")]
  [InlineData("undefined-power")]
  public async Task Invalid_classifications_are_rejected_for_private_drafts_and_publication(string invalid)
  {
    var input = Input([PickupSensingTechnology.Piezo]);
    switch (invalid)
    {
      case "empty": input.SensingTechnologies = []; break;
      case "duplicate": input.SensingTechnologies = [PickupSensingTechnology.Piezo, PickupSensingTechnology.Piezo]; break;
      case "undefined": input.SensingTechnologies = [(PickupSensingTechnology)99]; break;
      case "nonmagnetic-construction": input.MagneticCoilConstruction = MagneticCoilConstruction.Humbucker; break;
      case "unknown-construction":
        input.SensingTechnologies = null;
        input.MagneticCoilConstruction = MagneticCoilConstruction.SingleCoil;
        break;
      case "undefined-construction": input.MagneticCoilConstruction = (MagneticCoilConstruction)99; break;
      case "undefined-power": input.PowerRequirement = (PickupPowerRequirement)99; break;
    }

    var draftError = await Content.ValidateDraftAsync(input, null);
    Assert.NotNull(draftError);
    Assert.Equal(draftError, await Content.ValidateAsync(input, null));
    Assert.Equal(draftError, await Content.ValidateCommitAsync(Content.CreateSnapshot(11, null, input)));
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Power_requirement_is_valid_with_unknown_or_nonmagnetic_sensing(bool known)
  {
    var input = Input(known ? [PickupSensingTechnology.Microphone, PickupSensingTechnology.Piezo] : null);
    input.PowerRequirement = PickupPowerRequirement.Active;
    pickups.Setup(repository => repository.ExistsAsync(input.Name, null, null)).ReturnsAsync(false);

    Assert.Null(await Content.ValidateDraftAsync(input, null));
    Assert.Null(await Content.ValidateAsync(input, null));
    Assert.Null(await Content.ValidateCommitAsync(Content.CreateSnapshot(11, null, input)));
  }

  [Fact]
  public void Ordered_technology_edits_are_snapshot_content_and_only_publication_updates_the_product()
  {
    var original = new[] { PickupSensingTechnology.Piezo, PickupSensingTechnology.Magnetic };
    var entity = new Pickup
    {
      Id = 7,
      Name = "Combined pickup",
      SensingTechnologies = original,
      MagneticCoilConstruction = MagneticCoilConstruction.Humbucker,
      PowerRequirement = PickupPowerRequirement.Passive
    };
    var input = Input(original.ToArray());
    input.MagneticCoilConstruction = entity.MagneticCoilConstruction;
    input.PowerRequirement = entity.PowerRequirement;
    Assert.False(Content.HasChanges(entity, input));

    input.SensingTechnologies = [PickupSensingTechnology.Magnetic, PickupSensingTechnology.Piezo];
    Assert.True(Content.HasChanges(entity, input));
    var snapshot = Content.CreateSnapshot(11, entity, input);
    Assert.Equal(original, entity.SensingTechnologies);
    Assert.Equal(input.SensingTechnologies, snapshot.SensingTechnologies);
    Assert.False(Content.HasChanges(snapshot, input));

    Content.Apply(snapshot, entity);
    Assert.Equal(input.SensingTechnologies, entity.SensingTechnologies);
    snapshot.SensingTechnologies![0] = PickupSensingTechnology.Microphone;
    Assert.Equal(PickupSensingTechnology.Magnetic, entity.SensingTechnologies![0]);

    var unknown = Content.CreateSnapshot(12, entity, Input(null));
    Content.Apply(unknown, entity);
    Assert.Null(entity.SensingTechnologies);
    Assert.Null(entity.MagneticCoilConstruction);
    Assert.Null(entity.PowerRequirement);
  }

  [Fact]
  public async Task Committed_corrections_cannot_reorder_technologies_while_text_corrections_remain_available()
  {
    var snapshot = new PickupRevision(11)
    {
      Name = "Combined pickup",
      SensingTechnologies = [PickupSensingTechnology.Piezo, PickupSensingTechnology.Microphone]
    };
    var input = Input(snapshot.SensingTechnologies.ToArray());
    input.Description = "Corrected description";
    Assert.Null(await Content.ValidateCommittedEditAsync(snapshot, input));
    input.SensingTechnologies = [PickupSensingTechnology.Microphone, PickupSensingTechnology.Piezo];
    Assert.Equal("Changes to pickup classifications require a new revision.",
      await Content.ValidateCommittedEditAsync(snapshot, input));
  }

  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task Committed_corrections_reject_scalar_classification_changes(bool changeConstruction)
  {
    var snapshot = new PickupRevision(11)
    {
      Name = "Magnetic pickup",
      SensingTechnologies = [PickupSensingTechnology.Magnetic],
      MagneticCoilConstruction = MagneticCoilConstruction.Humbucker,
      PowerRequirement = PickupPowerRequirement.Active
    };
    var input = Input(snapshot.SensingTechnologies.ToArray());
    input.Name = "Corrected product name";
    input.Description = "Corrected description";
    input.MagneticCoilConstruction = snapshot.MagneticCoilConstruction;
    input.PowerRequirement = snapshot.PowerRequirement;
    Assert.Null(await Content.ValidateCommittedEditAsync(snapshot, input));

    if (changeConstruction) input.MagneticCoilConstruction = MagneticCoilConstruction.SingleCoil;
    else input.PowerRequirement = PickupPowerRequirement.Passive;

    Assert.Equal("Changes to pickup classifications require a new revision.",
      await Content.ValidateCommittedEditAsync(snapshot, input));
  }

  [Fact]
  public void Equivalent_multiline_descriptions_are_not_content_changes()
  {
    var entity = new Pickup
    {
      Name = "Combined pickup",
      Description = "First paragraph\n\nSecond paragraph"
    };
    var input = Input(null);
    input.Description = " First  paragraph\r\n\r\n\r\nSecond\tparagraph ";
    Assert.False(Content.HasChanges(entity, input));
    var snapshot = Content.CreateSnapshot(11, entity, input);
    Assert.Equal(entity.Description, snapshot.Description);
  }
}
