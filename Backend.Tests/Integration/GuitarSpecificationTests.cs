using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Backend.Entities.Revision;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class GuitarSpecificationTests : ApiTest
{
  [Theory]
  [InlineData(FingerboardRadiusType.Constant, false)]
  [InlineData(FingerboardRadiusType.Compound, false)]
  [InlineData(FingerboardRadiusType.Compound, true)]
  public async Task Known_radius_classifications_publish_with_unknown_measurements(
    FingerboardRadiusType radiusType, bool hasStartingRadius)
  {
    const decimal knownStartingRadius = 254.125m;
    decimal? startingRadius = hasStartingRadius ? knownStartingRadius : null;
    using var author = await Member();
    var snapshot = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Partially documented fingerboard",
      comment = "Document known geometry",
      fingerboardRadiusType = radiusType,
      fingerboardRadiusMm = startingRadius
    });
    Assert.Equal((int)radiusType, snapshot.GetProperty("fingerboardRadiusType").GetInt32());
    var guitarId = snapshot.GetProperty("guitarId").GetInt32();
    var published = await Read<GuitarDto>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal(radiusType, published.FingerboardRadiusType);
    Assert.Equal(startingRadius, published.FingerboardRadiusMm);
    Assert.Null(published.FingerboardEndRadiusMm);
  }

  [Fact]
  public async Task Canonical_guitar_type_filters_work_for_newest_and_popularity_browsing()
  {
    using var author = await Member();
    await Submit(author, "guitars", new { guitarType = GuitarType.Acoustic, name = "Acoustic model", comment = "Document model" });
    var electric = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Electric model",
      comment = "Document model"
    });
    var filter = Uri.EscapeDataString(JsonSerializer.Serialize(new
    {
      @operator = "and",
      items = new[] { new { field = "guitarType", value = (int)GuitarType.SolidBodyElectric } }
    }));
    foreach (var sort in new[] { "newest", "popularity" })
    {
      var records = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/guitars?sort={sort}&filters={filter}", Ct));
      Assert.Equal(electric.GetProperty("guitarId").GetInt32(), Assert.Single(records).GetProperty("id").GetInt32());
    }
    var invalid = Uri.EscapeDataString("""{"operator":"and","items":[{"field":"guitarType","value":0}]}""");
    await Status(await Anonymous.GetAsync($"/api/guitars?filters={invalid}", Ct), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Type_changes_publish_complete_state_preserve_typed_history_and_can_revert()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    var material = await Read<JsonElement>(await admin.PostAsJsonAsync("/api/materials", new { name = "Mahogany" }, Ct), HttpStatusCode.Created);
    var materialId = material.GetProperty("id").GetInt32();
    var original = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.Acoustic,
      name = "Type-changing guitar",
      comment = "Document acoustic",
      topMaterialId = materialId,
      bridgeMaterialId = materialId,
      numberOfStrings = 6,
      nutWidthMm = 43.125m
    });
    var guitarId = original.GetProperty("guitarId").GetInt32();
    var originalId = original.GetProperty("id").GetInt32();
    var electric = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Type-changing guitar",
      comment = "Document solid body",
      bodyMaterialId = materialId,
      bridgeMaterialId = materialId,
      saddleMaterialId = materialId,
      hasVibrato = true,
      numberOfStrings = 6,
      baseRevisionId = originalId
    }, guitarId);
    var electricId = electric.GetProperty("id").GetInt32();
    var current = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal((int)GuitarType.SolidBodyElectric, current.GetProperty("guitarType").GetInt32());
    Assert.Equal(JsonValueKind.Null, current.GetProperty("topMaterial").ValueKind);
    Assert.Equal(materialId, current.GetProperty("bridgeMaterial").GetProperty("id").GetInt32());
    Assert.Equal(materialId, current.GetProperty("saddleMaterial").GetProperty("id").GetInt32());
    Assert.Equal(JsonValueKind.Null, current.GetProperty("nutWidthMm").ValueKind);
    Assert.Equal(materialId, current.GetProperty("bodyMaterial").GetProperty("id").GetInt32());
    Assert.True(current.GetProperty("hasVibrato").GetBoolean());
    var historical = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/revisions/{originalId}", Ct));
    Assert.Equal((int)GuitarType.Acoustic, historical.GetProperty("guitarType").GetInt32());
    Assert.Equal(materialId, historical.GetProperty("topMaterial").GetProperty("id").GetInt32());
    Assert.Equal(43.125m, historical.GetProperty("nutWidthMm").GetDecimal());
    var diff = await Read<RevisionDiffDto>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/revisions/diff?revisionId1={originalId}&revisionId2={electricId}", Ct));
    Assert.Equal((int)GuitarType.Acoustic, ((JsonElement)diff.Changes["guitarType"].Old!).GetInt32());
    Assert.Equal((int)GuitarType.SolidBodyElectric, ((JsonElement)diff.Changes["guitarType"].New!).GetInt32());
    Assert.Null(diff.Changes["topMaterial"].New);
    Assert.Null(diff.Changes["bodyMaterial"].Old);
    var restored = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.Acoustic,
      name = "Type-changing guitar",
      comment = "Restore acoustic",
      topMaterialId = materialId,
      bridgeMaterialId = materialId,
      numberOfStrings = 6,
      nutWidthMm = 43.125m,
      baseRevisionId = electricId
    }, guitarId);
    Assert.Equal(3, restored.GetProperty("version").GetInt32());
    Assert.Equal(electricId, restored.GetProperty("parentRevisionId").GetInt32());
    current = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal(materialId, current.GetProperty("topMaterial").GetProperty("id").GetInt32());
    Assert.Equal(JsonValueKind.Null, current.GetProperty("bodyMaterial").ValueKind);
    Assert.Equal(JsonValueKind.Null, current.GetProperty("hasVibrato").ValueKind);
    await InDatabase(async db =>
    {
      Assert.Single(await db.Guitars.ToListAsync(Ct));
      Assert.Equal(2, await db.GuitarRevisions.OfType<AcousticGuitarRevision>().CountAsync(Ct));
      Assert.Single(await db.GuitarRevisions.OfType<SolidBodyElectricGuitarRevision>().ToListAsync(Ct));
    });
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Private_draft_type_replacement_keeps_identity_parent_privacy_and_concurrency(bool editExisting)
  {
    using var author = await Member();
    using var reviewer = await Member("Reviewer", "Moderator");
    JsonElement? original = editExisting ? await Submit(author, "guitars", new
    {
      guitarType = GuitarType.Acoustic,
      name = "Draft guitar",
      comment = "Document acoustic"
    }) : null;
    var guitarId = original?.GetProperty("guitarId").GetInt32();
    var parentId = original?.GetProperty("id").GetInt32();
    var path = guitarId == null ? "/api/guitars" : $"/api/guitars/{guitarId}/revisions";
    var draft = await Read<JsonElement>(await author.PostAsJsonAsync(path + "?draft=true", new
    {
      guitarType = GuitarType.Acoustic,
      name = "Draft guitar",
      comment = "Private acoustic",
      baseRevisionId = parentId,
      pickups = new[] { new { pickupText = "Custom soundhole pickup", position = PickupPosition.Soundhole } }
    }, Ct));
    var draftId = draft.GetProperty("id").GetInt32();
    var originalToken = draft.GetProperty("rowVersion").GetUInt32();
    var replacement = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/guitars/revisions/{draftId}", new
    {
      guitarType = GuitarType.HollowOrSemiHollowElectric,
      name = "Draft guitar",
      comment = "Private hollow",
      rowVersion = originalToken,
      pickups = new[] { new { pickupText = "Custom bridge pickup", position = PickupPosition.Bridge } }
    }, Ct));
    Assert.Equal(draftId, replacement.GetProperty("id").GetInt32());
    Assert.Equal(parentId, replacement.GetProperty("parentRevisionId").ValueKind == JsonValueKind.Null
      ? (int?)null : replacement.GetProperty("parentRevisionId").GetInt32());
    Assert.Equal((int)GuitarType.HollowOrSemiHollowElectric, replacement.GetProperty("guitarType").GetInt32());
    Assert.Equal("Draft", replacement.GetProperty("status").GetString());
    await Status(await reviewer.GetAsync($"/api/guitars/revisions/{draftId}", Ct), HttpStatusCode.NotFound);
    await Status(await Anonymous.GetAsync($"/api/guitars/revisions/{draftId}", Ct), HttpStatusCode.NotFound);
    await Status(await author.PatchAsJsonAsync($"/api/guitars/revisions/{draftId}", new
    {
      guitarType = GuitarType.Classical,
      name = "Stale draft",
      comment = "Stale edit",
      rowVersion = originalToken
    }, Ct), HttpStatusCode.Conflict);
    var published = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/guitars/revisions/{draftId}?submit=true", new
    {
      guitarType = GuitarType.HollowOrSemiHollowElectric,
      bodyConstruction = GuitarBodyConstruction.SemiHollow,
      name = "Draft guitar",
      comment = "Publish hollow",
      rowVersion = replacement.GetProperty("rowVersion").GetUInt32(),
      pickups = new[] { new { pickupText = "Custom bridge pickup", position = PickupPosition.Bridge } }
    }, Ct));
    Assert.Equal(draftId, published.GetProperty("id").GetInt32());
    Assert.Equal(editExisting ? 2 : 1, published.GetProperty("version").GetInt32());
    if (guitarId != null) Assert.Equal(guitarId, published.GetProperty("guitarId").GetInt32());
    await InDatabase(async db =>
    {
      var snapshot = await db.GuitarRevisions.Include(r => r.RevisionMetadata).SingleAsync(r => r.Id == draftId, Ct);
      Assert.IsType<HollowOrSemiHollowElectricGuitarRevision>(snapshot);
      Assert.Equal(parentId, snapshot.RevisionMetadata.ParentRevisionId);
      Assert.Equal(PickupPosition.Bridge, Assert.Single(snapshot.Pickups).Position);
      Assert.Equal("Custom bridge pickup", Assert.Single(snapshot.Pickups).PickupText);
    });
  }

  [Fact]
  public async Task Ordered_repeated_and_text_pickups_round_trip_and_reordering_is_a_full_snapshot_change()
  {
    using var author = await Member();
    var product = await Submit(author, "pickups", new
    {
      name = "Shared pickup",
      comment = "Document product",
      sensingTechnologies = new[] { PickupSensingTechnology.Magnetic }
    });
    var pickupId = product.GetProperty("pickupId").GetInt32();
    var before = new[]
    {
      new GuitarPickupInput { PickupId = pickupId, Position = PickupPosition.Neck },
      new GuitarPickupInput { PickupText = "  Custom   piezo  ", Position = PickupPosition.UnderSaddle },
      new GuitarPickupInput { PickupId = pickupId, Position = PickupPosition.Bridge }
    };
    var original = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Pickup guitar",
      comment = "Document installations",
      pickups = before
    });
    var guitarId = original.GetProperty("guitarId").GetInt32();
    var after = new[] { before[2], before[0], before[1] with { PickupText = "Custom piezo" } };
    var updated = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Pickup guitar",
      comment = "Change installation order",
      pickups = after,
      baseRevisionId = original.GetProperty("id").GetInt32()
    }, guitarId);
    var current = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    var installations = current.GetProperty("pickups").EnumerateArray().ToArray();
    Assert.Equal(new[] { 0, 1, 2 }, installations.Select(p => p.GetProperty("ordinal").GetInt32()));
    Assert.Equal(new[] { PickupPosition.Bridge, PickupPosition.Neck, PickupPosition.UnderSaddle },
      installations.Select(p => (PickupPosition)p.GetProperty("position").GetInt32()));
    Assert.Equal(pickupId, installations[0].GetProperty("pickup").GetProperty("id").GetInt32());
    Assert.Equal(pickupId, installations[1].GetProperty("pickup").GetProperty("id").GetInt32());
    Assert.Equal("Custom piezo", installations[2].GetProperty("pickupText").GetString());
    var diff = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/revisions/diff?revisionId1={original.GetProperty("id")}&revisionId2={updated.GetProperty("id")}", Ct));
    var change = diff.GetProperty("changes").GetProperty("pickups");
    Assert.True(JsonElement.DeepEquals(original.GetProperty("pickups"), change.GetProperty("old")));
    Assert.True(JsonElement.DeepEquals(updated.GetProperty("pickups"), change.GetProperty("new")));
    await Status(await author.PostAsJsonAsync($"/api/guitars/{guitarId}/revisions", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Pickup guitar",
      comment = "Equivalent normalized input",
      pickups = after.Select(p => p.PickupText == null ? p : p with { PickupText = "  Custom\t  piezo  " }).ToArray()
    }, Ct), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      Assert.Equal(2, await db.GuitarRevisions.CountAsync(Ct));
      Assert.Equal(3, await db.RevisionMetadatas.CountAsync(Ct));
    });
  }

  [Fact]
  public async Task Committed_corrections_keep_type_and_installation_order_and_preserve_historical_live_state()
  {
    using var author = await Member();
    using var reviewer = await Member("Reviewer", "Moderator");
    GuitarPickupInput[] pickups =
    [
      new() { PickupText = "Neck unit", Position = PickupPosition.Neck },
      new() { PickupText = "Bridge unit", Position = PickupPosition.Bridge }
    ];
    var original = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Corrected guitar",
      description = "Original",
      comment = "Document guitar",
      pickups
    });
    var guitarId = original.GetProperty("guitarId").GetInt32();
    var revisionId = original.GetProperty("id").GetInt32();
    var token = original.GetProperty("rowVersion").GetUInt32();
    await Status(await reviewer.PatchAsJsonAsync($"/api/guitars/revisions/{revisionId}", new
    {
      guitarType = GuitarType.Acoustic,
      name = "Corrected guitar",
      comment = "Change type",
      rowVersion = token
    }, Ct), HttpStatusCode.BadRequest);
    await Status(await reviewer.PatchAsJsonAsync($"/api/guitars/revisions/{revisionId}", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Corrected guitar",
      comment = "Reorder installations",
      rowVersion = token,
      pickups = pickups.Reverse().ToArray()
    }, Ct), HttpStatusCode.BadRequest);
    await Status(await reviewer.PatchAsJsonAsync($"/api/guitars/revisions/{revisionId}", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Corrected guitar",
      comment = "Invalid installation",
      rowVersion = token,
      pickups = new GuitarPickupInput?[] { null }
    }, Ct), HttpStatusCode.BadRequest);
    var beforeCorrection = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal((int)GuitarType.SolidBodyElectric, beforeCorrection.GetProperty("guitarType").GetInt32());
    Assert.Equal(pickups.Select(pickup => pickup.Position),
      beforeCorrection.GetProperty("pickups").EnumerateArray().Select(pickup => (PickupPosition?)pickup.GetProperty("position").GetInt32()));
    var corrected = await Read<JsonElement>(await reviewer.PatchAsJsonAsync($"/api/guitars/revisions/{revisionId}", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Corrected guitar",
      description = "Corrected text",
      comment = "Correct wording",
      rowVersion = token,
      pickups
    }, Ct));
    Assert.Equal(revisionId, corrected.GetProperty("id").GetInt32());
    var current = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal("Corrected text", current.GetProperty("description").GetString());
    var latest = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Corrected guitar",
      description = "Current text",
      comment = "New description",
      pickups,
      baseRevisionId = revisionId
    }, guitarId);
    await Read<JsonElement>(await reviewer.PatchAsJsonAsync($"/api/guitars/revisions/{revisionId}", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Corrected guitar",
      description = "Historical wording",
      comment = "Correct history",
      rowVersion = corrected.GetProperty("rowVersion").GetUInt32(),
      pickups
    }, Ct));
    current = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", Ct));
    Assert.Equal("Current text", current.GetProperty("description").GetString());
    Assert.Equal(latest.GetProperty("id").GetInt32(), current.GetProperty("baseRevisionId").GetInt32());
    var audit = await Read<JsonElement[]>(await reviewer.GetAsync("/api/moderation/audit", Ct));
    Assert.Equal(2, audit.Count(item => item.GetProperty("action").GetString() == "Revision edit"));
  }

  [Theory]
  [InlineData("numberOfStrings", 7)]
  [InlineData("nutWidthMm", 43)]
  [InlineData("neckJoint", (int)GuitarNeckJoint.BoltOn)]
  [InlineData("hasVibrato", true)]
  public async Task Committed_corrections_cannot_bypass_revisions_for_structured_specifications(string field, object value)
  {
    using var author = await Member();
    using var reviewer = await Member("Reviewer", "Moderator");
    var original = await Submit(author, "guitars", new
    {
      guitarType = GuitarType.SolidBodyElectric,
      name = "Structured guitar",
      description = "Original",
      comment = "Document guitar",
      numberOfStrings = 6
    });
    var revisionId = original.GetProperty("id").GetInt32();
    var input = new Dictionary<string, object?>
    {
      ["guitarType"] = GuitarType.SolidBodyElectric,
      ["name"] = "Structured guitar",
      ["description"] = "Original",
      ["comment"] = "Attempt structured correction",
      ["rowVersion"] = original.GetProperty("rowVersion").GetUInt32(),
      ["numberOfStrings"] = 6
    };
    input[field] = value;
    var response = await reviewer.PatchAsJsonAsync($"/api/guitars/revisions/{revisionId}", input, Ct);
    await Status(response, HttpStatusCode.BadRequest);
    Assert.Contains("require a new revision", await response.Content.ReadAsStringAsync(Ct));
    var current = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{original.GetProperty("guitarId")}", Ct));
    Assert.Equal(original.GetProperty(field).GetRawText(), current.GetProperty(field).GetRawText());
    await InDatabase(async db => Assert.Single(await db.GuitarRevisions.ToListAsync(Ct)));
  }

  [Theory]
  [InlineData("""{"name":"No type","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":0,"name":"Unknown","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":1,"guitarType":3,"name":"Duplicate type","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":3,"topMaterialId":1,"name":"Inapplicable","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":4,"bodyConstruction":9,"name":"Invalid construction","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":1,"neckJoint":9,"name":"Invalid joint","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":3,"nutWidthMm":42.1234,"name":"Invalid precision","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":1,"fingerboardRadiusType":1,"fingerboardRadiusMm":400,"name":"Flat radius","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":3,"pickups":[{"pickupId":1,"pickupText":"Both"}],"name":"Invalid installation","comment":"Invalid"}""")]
  [InlineData("""{"guitarType":3,"pickups":[null],"name":"Null installation","comment":"Invalid"}""")]
  public async Task Invalid_discriminated_content_leaves_no_revision_or_public_entry(string json)
  {
    using var author = await Member();
    using var content = new StringContent(json, System.Text.Encoding.UTF8, "application/json");
    await Status(await author.PostAsync("/api/guitars", content, Ct), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.Guitars.ToListAsync(Ct));
      Assert.Empty(await db.RevisionMetadatas.ToListAsync(Ct));
    });
  }

  private static CancellationToken Ct => TestContext.Current.CancellationToken;
}
