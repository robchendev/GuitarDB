using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class PickupProductTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;

  private static PickupCreateRevisionDto Input(params PickupSensingTechnology[] technologies)
    => new()
    {
      Name = "Combined pickup",
      Comment = "Specify the pickup",
      SensingTechnologies = technologies.Length == 0 ? null : technologies,
      PowerRequirement = PickupPowerRequirement.Active
    };

  [Fact]
  public async Task Ordered_product_classifications_round_trip_through_publication_history_diff_and_lookup()
  {
    using var author = await Member();
    var input = Input(PickupSensingTechnology.Piezo, PickupSensingTechnology.Microphone);
    var initial = await Submit(author, "pickups", input);
    var pickupId = initial.GetProperty("pickupId").GetInt32();
    var initialRevisionId = initial.GetProperty("id").GetInt32();
    Assert.Equal(new[] { 2, 3 }, Technologies(initial));
    Assert.Equal((int)PickupPowerRequirement.Active, initial.GetProperty("powerRequirement").GetInt32());
    Assert.Equal(JsonValueKind.Null, initial.GetProperty("magneticCoilConstruction").ValueKind);

    input.BaseRevisionId = initialRevisionId;
    await InDatabase(async db =>
    {
      var before = await db.Pickups.AsNoTracking().SingleAsync(pickup => pickup.Id == pickupId, Ct);
      await Status(await author.PostAsJsonAsync($"/api/pickups/{pickupId}/revisions", input, Ct), HttpStatusCode.BadRequest);
      var unchanged = await db.Pickups.AsNoTracking().SingleAsync(pickup => pickup.Id == pickupId, Ct);
      Assert.Equal(before.RowVersion, unchanged.RowVersion);
      Assert.Equal(before.SensingTechnologies, unchanged.SensingTechnologies);
      Assert.Equal(1, await db.PickupRevisions.CountAsync(Ct));
      Assert.Equal(1, await db.RevisionMetadatas.CountAsync(Ct));
    });

    input.SensingTechnologies = [PickupSensingTechnology.Microphone, PickupSensingTechnology.Piezo];
    var published = await Submit(author, "pickups", input, pickupId);
    Assert.Equal(2, published.GetProperty("version").GetInt32());
    Assert.Equal(initialRevisionId, published.GetProperty("parentRevisionId").GetInt32());
    var live = await Read<JsonElement>(await Anonymous.GetAsync($"/api/pickups/{pickupId}", Ct));
    Assert.Equal(new[] { 3, 2 }, Technologies(live));
    var historical = await Read<JsonElement>(await Anonymous.GetAsync($"/api/pickups/revisions/{initialRevisionId}", Ct));
    Assert.Equal(new[] { 2, 3 }, Technologies(historical));

    var diff = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/pickups/{pickupId}/revisions/diff?revisionId1={initialRevisionId}&revisionId2={published.GetProperty("id")}", Ct));
    var technologyChange = diff.GetProperty("changes").GetProperty("sensingTechnologies");
    Assert.Equal(new[] { 2, 3 }, technologyChange.GetProperty("old").EnumerateArray().Select(value => value.GetInt32()));
    Assert.Equal(new[] { 3, 2 }, technologyChange.GetProperty("new").EnumerateArray().Select(value => value.GetInt32()));
    var lookup = Assert.Single(await Read<JsonElement[]>(await Anonymous.GetAsync("/api/pickups?name=Combined", Ct)));
    Assert.Equal(pickupId, lookup.GetProperty("id").GetInt32());
    Assert.Equal(new[] { 3, 2 }, Technologies(lookup));
    Assert.Equal((int)PickupPowerRequirement.Active, lookup.GetProperty("powerRequirement").GetInt32());
  }

  [Fact]
  public async Task Drafts_allow_unknown_sensing_and_independent_power_but_reject_invalid_known_classifications()
  {
    using var author = await Member();
    var input = Input();
    input.Name = "";
    var draft = await Read<JsonElement>(await author.PostAsJsonAsync("/api/pickups?draft=true", input, Ct));
    Assert.Equal("Draft", draft.GetProperty("status").GetString());
    Assert.Equal(JsonValueKind.Null, draft.GetProperty("sensingTechnologies").ValueKind);
    Assert.Equal((int)PickupPowerRequirement.Active, draft.GetProperty("powerRequirement").GetInt32());

    input.Name = "Known pickup";
    input.SensingTechnologies = [];
    await Status(await author.PostAsJsonAsync("/api/pickups?draft=true", input, Ct), HttpStatusCode.BadRequest);
    input.SensingTechnologies = [PickupSensingTechnology.Piezo, PickupSensingTechnology.Piezo];
    await Status(await author.PostAsJsonAsync("/api/pickups", input, Ct), HttpStatusCode.BadRequest);
    input.SensingTechnologies = [PickupSensingTechnology.Piezo];
    input.MagneticCoilConstruction = MagneticCoilConstruction.Humbucker;
    await Status(await author.PostAsJsonAsync("/api/pickups?draft=true", input, Ct), HttpStatusCode.BadRequest);

    input.SensingTechnologies = [PickupSensingTechnology.Magnetic, PickupSensingTechnology.Piezo];
    var valid = await Submit(author, "pickups", input);
    Assert.Equal((int)MagneticCoilConstruction.Humbucker, valid.GetProperty("magneticCoilConstruction").GetInt32());
    Assert.Equal((int)PickupPowerRequirement.Active, valid.GetProperty("powerRequirement").GetInt32());
  }

  [Fact]
  public async Task Moderator_corrections_cannot_reorder_current_or_historical_product_technologies()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var input = Input(PickupSensingTechnology.Piezo, PickupSensingTechnology.Microphone);
    var initial = await Submit(author, "pickups", input);
    var pickupId = initial.GetProperty("pickupId").GetInt32();
    input.RowVersion = initial.GetProperty("rowVersion").GetUInt32();
    input.SensingTechnologies = [PickupSensingTechnology.Microphone, PickupSensingTechnology.Piezo];
    await Status(await moderator.PatchAsJsonAsync($"/api/pickups/revisions/{initial.GetProperty("id")}", input, Ct),
      HttpStatusCode.BadRequest);
    Assert.Equal(new[] { 2, 3 }, Technologies(await Read<JsonElement>(
      await Anonymous.GetAsync($"/api/pickups/{pickupId}", Ct))));

    input.RowVersion = null;
    input.BaseRevisionId = initial.GetProperty("id").GetInt32();
    var published = await Submit(author, "pickups", input, pickupId);
    var old = await Read<JsonElement>(await moderator.GetAsync($"/api/pickups/revisions/{initial.GetProperty("id")}", Ct));
    input.RowVersion = old.GetProperty("rowVersion").GetUInt32();
    await Status(await moderator.PatchAsJsonAsync($"/api/pickups/revisions/{initial.GetProperty("id")}", input, Ct),
      HttpStatusCode.BadRequest);
    var retained = await Read<JsonElement>(await Anonymous.GetAsync($"/api/pickups/revisions/{initial.GetProperty("id")}", Ct));
    Assert.Equal(new[] { 2, 3 }, Technologies(retained));

    input.RowVersion = published.GetProperty("rowVersion").GetUInt32();
    input.Description = "Corrected product description";
    var corrected = await Read<JsonElement>(await moderator.PatchAsJsonAsync(
      $"/api/pickups/revisions/{published.GetProperty("id")}", input, Ct));
    Assert.Equal("Corrected product description", corrected.GetProperty("description").GetString());
    Assert.Equal(new[] { 3, 2 }, Technologies(corrected));
    var live = await Read<JsonElement>(await Anonymous.GetAsync($"/api/pickups/{pickupId}", Ct));
    Assert.Equal("Corrected product description", live.GetProperty("description").GetString());
    Assert.Equal(new[] { 3, 2 }, Technologies(live));
  }

  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task Moderator_corrections_cannot_change_scalar_product_classifications(bool changeConstruction)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var input = Input(PickupSensingTechnology.Magnetic);
    input.MagneticCoilConstruction = MagneticCoilConstruction.Humbucker;
    var initial = await Submit(author, "pickups", input);
    var pickupId = initial.GetProperty("pickupId").GetInt32();
    var revisionId = initial.GetProperty("id").GetInt32();
    input.RowVersion = initial.GetProperty("rowVersion").GetUInt32();
    if (changeConstruction) input.MagneticCoilConstruction = MagneticCoilConstruction.SingleCoil;
    else input.PowerRequirement = PickupPowerRequirement.Passive;

    await Status(await moderator.PatchAsJsonAsync($"/api/pickups/revisions/{revisionId}", input, Ct),
      HttpStatusCode.BadRequest);

    var snapshot = await Read<JsonElement>(await Anonymous.GetAsync($"/api/pickups/revisions/{revisionId}", Ct));
    var live = await Read<JsonElement>(await Anonymous.GetAsync($"/api/pickups/{pickupId}", Ct));
    Assert.Equal(initial.GetProperty("rowVersion").GetUInt32(), snapshot.GetProperty("rowVersion").GetUInt32());
    var field = changeConstruction ? "magneticCoilConstruction" : "powerRequirement";
    foreach (var product in new[] { snapshot, live })
      Assert.Equal(initial.GetProperty(field).GetInt32(), product.GetProperty(field).GetInt32());
  }

  private static int[] Technologies(JsonElement pickup)
    => pickup.GetProperty("sensingTechnologies").EnumerateArray().Select(value => value.GetInt32()).ToArray();
}
