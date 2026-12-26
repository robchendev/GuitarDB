using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class TunerMachineHeadTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private const string Resource = "tuner-machine-heads";

  [Fact]
  public async Task Model_brand_and_description_publish_with_history_diff_lookup_and_revert()
  {
    using var author = await Member();
    var brand = await Submit(author, "brands", new { name = "Gotoh", comment = "Document brand" });
    var brandId = brand.GetProperty("brandId").GetInt32();
    var input = new TunerMachineHeadCreateRevisionDto
    {
      Name = " 510 ",
      BrandId = brandId,
      Description = "First   paragraph.\n\n\nSecond\t paragraph.",
      Comment = "Document tuner"
    };
    var first = await Submit(author, Resource, input);
    var entityId = first.GetProperty("tunerMachineHeadId").GetInt32();
    var firstId = first.GetProperty("id").GetInt32();
    Assert.Equal("510", first.GetProperty("name").GetString());
    Assert.Equal(brandId, first.GetProperty("brand").GetProperty("id").GetInt32());
    Assert.Equal("First paragraph.\n\nSecond paragraph.", first.GetProperty("description").GetString());

    input.Name = "510 model";
    input.Description = "Updated description";
    input.BaseRevisionId = firstId;
    var second = await Submit(author, Resource, input, entityId);
    Assert.Equal(2, second.GetProperty("version").GetInt32());
    Assert.Equal(firstId, second.GetProperty("parentRevisionId").GetInt32());
    var live = await Read<TunerMachineHeadDto>(await Anonymous.GetAsync($"/api/{Resource}/{entityId}", Ct));
    Assert.Equal("510 model", live.Name);
    Assert.Equal(second.GetProperty("id").GetInt32(), live.BaseRevisionId);
    var old = await Read<TunerMachineHeadRevisionSnapshotDto>(
      await Anonymous.GetAsync($"/api/{Resource}/revisions/{firstId}", Ct));
    Assert.Equal("510", old.Name);
    Assert.Equal("First paragraph.\n\nSecond paragraph.", old.Description);

    var historyResponse = await Anonymous.GetAsync($"/api/{Resource}/{entityId}/revisions", Ct);
    Assert.Equal("Gotoh 510 model", Assert.Single(historyResponse.Headers.GetValues("Tuner-Machine-Head-Name")));
    Assert.Equal(2, (await Read<JsonElement[]>(historyResponse)).Length);
    var diff = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/{Resource}/{entityId}/revisions/diff?revisionId1={firstId}&revisionId2={second.GetProperty("id")}", Ct));
    Assert.Equal("510", diff.GetProperty("changes").GetProperty("name").GetProperty("old").GetString());
    Assert.Equal("510 model", diff.GetProperty("changes").GetProperty("name").GetProperty("new").GetString());
    var lookup = Assert.Single(await Read<TunerMachineHeadDto[]>(
      await Anonymous.GetAsync($"/api/{Resource}?name=Gotoh%20510", Ct)));
    Assert.Equal(entityId, lookup.Id);
    Assert.Equal("Gotoh", lookup.Brand?.Name);
    var filter = Uri.EscapeDataString(JsonSerializer.Serialize(new
    {
      @operator = "and",
      items = new[] { new { field = "brandId", value = brandId } }
    }));
    Assert.Equal(entityId, Assert.Single(await Read<TunerMachineHeadDto[]>(
      await Anonymous.GetAsync($"/api/{Resource}?filters={filter}", Ct))).Id);

    input.Name = old.Name;
    input.Description = old.Description;
    input.BaseRevisionId = second.GetProperty("id").GetInt32();
    var reverted = await Submit(author, Resource, input, entityId);
    Assert.Equal(3, reverted.GetProperty("version").GetInt32());
    Assert.Equal("510", (await Read<TunerMachineHeadDto>(
      await Anonymous.GetAsync($"/api/{Resource}/{entityId}", Ct))).Name);
    var recent = await Read<JsonElement[]>(await Anonymous.GetAsync("/api/revisions/recent", Ct));
    var entry = Assert.Single(recent, r => r.GetProperty("id").GetInt32() == reverted.GetProperty("id").GetInt32());
    Assert.Equal("Tuner machine head", entry.GetProperty("entityType").GetString());
    Assert.Equal("Gotoh 510", entry.GetProperty("entityName").GetString());
  }

  [Fact]
  public async Task Names_are_required_and_unique_per_brand_and_invalid_brands_are_rejected()
  {
    using var author = await Member();
    var input = new TunerMachineHeadCreateRevisionDto { Name = " ", Comment = "Document tuner" };
    var missing = await author.PostAsJsonAsync($"/api/{Resource}", input, Ct);
    await Status(missing, HttpStatusCode.BadRequest);
    Assert.Contains("model is required", await missing.Content.ReadAsStringAsync(Ct));
    input.Name = "510";
    input.BrandId = int.MaxValue;
    var invalid = await author.PostAsJsonAsync($"/api/{Resource}", input, Ct);
    await Status(invalid, HttpStatusCode.BadRequest);
    Assert.Contains("does not exist", await invalid.Content.ReadAsStringAsync(Ct));
    await Status(await author.PostAsJsonAsync($"/api/{Resource}?draft=true", input, Ct), HttpStatusCode.BadRequest);

    input.BrandId = null;
    var first = await Submit(author, Resource, input);
    input.Name = " 510 ";
    await Status(await author.PostAsJsonAsync($"/api/{Resource}", input, Ct), HttpStatusCode.BadRequest);
    input.Name = "AbC";
    await Submit(author, Resource, input);
    input.Name = "abc";
    await Status(await author.PostAsJsonAsync($"/api/{Resource}", input, Ct), HttpStatusCode.BadRequest);
    var brand = await Submit(author, "brands", new { name = "Gotoh", comment = "Document brand" });
    input.Name = "510";
    input.BrandId = brand.GetProperty("brandId").GetInt32();
    var branded = await Submit(author, Resource, input);
    Assert.NotEqual(first.GetProperty("tunerMachineHeadId").GetInt32(), branded.GetProperty("tunerMachineHeadId").GetInt32());
    var live = await Read<TunerMachineHeadDto>(await Anonymous.GetAsync(
      $"/api/{Resource}/{branded.GetProperty("tunerMachineHeadId")}", Ct));
    Assert.Equal(input.BrandId, live.Brand?.Id);
  }

  [Fact]
  public async Task Incomplete_drafts_are_private_and_require_a_model_to_publish()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var input = new TunerMachineHeadCreateRevisionDto { Name = "", Comment = "" };
    var draft = await Read<TunerMachineHeadRevisionSnapshotDto>(
      await author.PostAsJsonAsync($"/api/{Resource}?draft=true", input, Ct));
    Assert.Equal("Draft", draft.Status);
    Assert.Null(draft.TunerMachineHeadId);
    foreach (var reader in new[] { Anonymous, moderator })
      await Status(await reader.GetAsync($"/api/{Resource}/revisions/{draft.Id}", Ct), HttpStatusCode.NotFound);
    var drafts = await Read<JsonElement[]>(await author.GetAsync("/api/revisions/drafts", Ct));
    Assert.Equal("Tuner machine head", Assert.Single(drafts).GetProperty("entityType").GetString());
    input.RowVersion = draft.RowVersion;
    input.Comment = "Document tuner";
    await Status(await author.PatchAsJsonAsync($"/api/{Resource}/revisions/{draft.Id}?submit=true", input, Ct),
      HttpStatusCode.BadRequest);
    input.Name = "510";
    var published = await Read<TunerMachineHeadRevisionSnapshotDto>(
      await author.PatchAsJsonAsync($"/api/{Resource}/revisions/{draft.Id}?submit=true", input, Ct));
    Assert.Equal(draft.Id, published.Id);
    Assert.Equal("Committed", published.Status);
    Assert.Equal(1, published.Version);
    Assert.Equal("510", (await Read<TunerMachineHeadDto>(await Anonymous.GetAsync(
      $"/api/{Resource}/{published.TunerMachineHeadId}", Ct))).Name);
  }

  [Fact]
  public async Task Moderator_corrections_update_current_content_but_not_live_content_from_historical_revisions()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var input = new TunerMachineHeadCreateRevisionDto { Name = "510", Comment = "Document tuner", Description = "Original" };
    var first = await Submit(author, Resource, input);
    var entityId = first.GetProperty("tunerMachineHeadId").GetInt32();
    input.RowVersion = first.GetProperty("rowVersion").GetUInt32();
    input.Description = "Current correction";
    var corrected = await Read<TunerMachineHeadRevisionSnapshotDto>(await moderator.PatchAsJsonAsync(
      $"/api/{Resource}/revisions/{first.GetProperty("id")}", input, Ct));
    Assert.Equal(1, corrected.Version);
    Assert.Equal("Current correction", (await Read<TunerMachineHeadDto>(
      await Anonymous.GetAsync($"/api/{Resource}/{entityId}", Ct))).Description);
    var publicSnapshot = await Read<TunerMachineHeadRevisionSnapshotDto>(
      await Anonymous.GetAsync($"/api/{Resource}/revisions/{corrected.Id}", Ct));
    Assert.True(publicSnapshot.IsModerated);
    Assert.Null(publicSnapshot.UpdatedBy);
    Assert.Null(publicSnapshot.UpdatedById);
    var staffSnapshot = await Read<TunerMachineHeadRevisionSnapshotDto>(
      await moderator.GetAsync($"/api/{Resource}/revisions/{corrected.Id}", Ct));
    Assert.Equal("Reviewer", staffSnapshot.UpdatedBy);

    input.RowVersion = null;
    input.BaseRevisionId = corrected.Id;
    input.Description = "Second version";
    await Submit(author, Resource, input, entityId);
    input.RowVersion = corrected.RowVersion;
    input.Description = "Historical correction";
    var historical = await Read<TunerMachineHeadRevisionSnapshotDto>(
      await moderator.PatchAsJsonAsync($"/api/{Resource}/revisions/{corrected.Id}", input, Ct));
    Assert.Equal("Historical correction", historical.Description);
    Assert.Equal("Second version", (await Read<TunerMachineHeadDto>(
      await Anonymous.GetAsync($"/api/{Resource}/{entityId}", Ct))).Description);
  }

  [Theory]
  [InlineData(GuitarType.Acoustic)]
  [InlineData(GuitarType.Classical)]
  [InlineData(GuitarType.SolidBodyElectric)]
  [InlineData(GuitarType.HollowOrSemiHollowElectric)]
  public async Task Optional_installed_tuner_publishes_clears_diffs_and_reverts_independently_of_guitar_tuner_specs(GuitarType type)
  {
    using var author = await Member();
    var tuner = await Submit(author, Resource, new { name = "510", comment = "Document tuner" });
    var tunerId = tuner.GetProperty("tunerMachineHeadId").GetInt32();
    var content = new Dictionary<string, object?>
    {
      ["guitarType"] = type,
      ["name"] = "Installed tuner guitar",
      ["comment"] = "Document installed tuner",
      ["tunerMachineHeadId"] = tunerId,
      ["lockingTuners"] = true,
      ["tunerGearRatio"] = 18.5m
    };
    if (type == GuitarType.HollowOrSemiHollowElectric)
      content["bodyConstruction"] = GuitarBodyConstruction.SemiHollow;
    var first = await Submit(author, "guitars", content);
    var guitarId = first.GetProperty("guitarId").GetInt32();
    var firstId = first.GetProperty("id").GetInt32();
    Assert.Equal(tunerId, first.GetProperty("tunerMachineHead").GetProperty("id").GetInt32());
    var live = await Read<GuitarDto>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal(tunerId, live.TunerMachineHead?.Id);
    Assert.True(live.LockingTuners);
    Assert.Equal(18.5m, live.TunerGearRatio);
    content["tunerMachineHeadId"] = null;
    content["baseRevisionId"] = firstId;
    var second = await Submit(author, "guitars", content, guitarId);
    var cleared = await Read<GuitarDto>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Null(cleared.TunerMachineHead);
    Assert.True(cleared.LockingTuners);
    Assert.Equal(18.5m, cleared.TunerGearRatio);
    var historical = await Read<GuitarRevisionSnapshotDto>(await Anonymous.GetAsync($"/api/guitars/revisions/{firstId}", Ct));
    Assert.Equal(tunerId, historical.TunerMachineHead?.Id);
    var diff = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/revisions/diff?revisionId1={firstId}&revisionId2={second.GetProperty("id")}", Ct));
    var change = diff.GetProperty("changes").GetProperty("tunerMachineHead");
    Assert.Equal(tunerId, change.GetProperty("old").GetProperty("id").GetInt32());
    Assert.Equal(JsonValueKind.Null, change.GetProperty("new").ValueKind);
    content["tunerMachineHeadId"] = tunerId;
    content["baseRevisionId"] = second.GetProperty("id").GetInt32();
    var reverted = await Submit(author, "guitars", content, guitarId);
    Assert.Equal(3, reverted.GetProperty("version").GetInt32());
    Assert.Equal(tunerId, (await Read<GuitarDto>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct))).TunerMachineHead?.Id);
  }

  [Fact]
  public async Task Guitar_links_reject_unknown_tuners_in_drafts_and_publications_and_cannot_be_changed_by_corrections()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var input = new Dictionary<string, object?>
    {
      ["guitarType"] = GuitarType.SolidBodyElectric,
      ["name"] = "Installed tuner guitar",
      ["comment"] = "Document guitar",
      ["tunerMachineHeadId"] = int.MaxValue
    };
    foreach (var path in new[] { "/api/guitars", "/api/guitars?draft=true" })
      await Status(await author.PostAsJsonAsync(path, input, Ct), HttpStatusCode.BadRequest);
    input["tunerMachineHeadId"] = null;
    var initial = await Submit(author, "guitars", input);
    var tuner = await Submit(author, Resource, new { name = "510", comment = "Document tuner" });
    input["tunerMachineHeadId"] = tuner.GetProperty("tunerMachineHeadId").GetInt32();
    input["rowVersion"] = initial.GetProperty("rowVersion").GetUInt32();
    await Status(await moderator.PatchAsJsonAsync($"/api/guitars/revisions/{initial.GetProperty("id")}", input, Ct),
      HttpStatusCode.BadRequest);
    var live = await Read<GuitarDto>(await Anonymous.GetAsync($"/api/guitars/{initial.GetProperty("guitarId")}", Ct));
    Assert.Null(live.TunerMachineHead);
    Assert.Equal("Installed tuner guitar", live.Name);
    await InDatabase(async db => Assert.Equal(1, await db.GuitarRevisions.CountAsync(Ct)));
  }
}
