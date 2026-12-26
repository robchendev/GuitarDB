using System.Net;
using System.Text.Json;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Enums;

namespace Backend.Tests.Integration;

public sealed class StructuredTreeFilterTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static object Condition(string field, object? value, string comparison = "eq")
    => new { field, value, comparison };
  private static object Group(string operation, params object[] items) => new { @operator = operation, items };

  private async Task<int[]> Matches(object group, string directory = "guitars", string sort = "newest")
  {
    var filter = Uri.EscapeDataString(JsonSerializer.Serialize(group));
    var records = await Read<JsonElement[]>(await Anonymous.GetAsync(
      $"/api/{directory}?pageSize=50&sort={sort}&filters={filter}", Ct));
    return records.Select(record => record.GetProperty("id").GetInt32()).Order().ToArray();
  }

  [Fact]
  public async Task Installed_tuner_reference_filters_Gotoh510_and_combines_numeric_nested_groups_in_both_sorts()
  {
    var tuner = new TunerMachineHead { Name = "Gotoh510", Brand = new Brand { Name = "Gotoh" } };
    var other = new TunerMachineHead { Name = "Other model" };
    Guitar[] guitars =
    [
      new() { Name = "Matching guitar", GuitarType = GuitarType.SolidBodyElectric, TunerMachineHead = tuner, WeightGrams = 3200, TunerGearRatio = 21m },
      new() { Name = "Heavier guitar", GuitarType = GuitarType.Acoustic, TunerMachineHead = tuner, WeightGrams = 4000, TunerGearRatio = 21m },
      new() { Name = "Different tuner", GuitarType = GuitarType.SolidBodyElectric, TunerMachineHead = other, WeightGrams = 3000, TunerGearRatio = 18m },
      new() { Name = "Unknown tuner", GuitarType = GuitarType.SolidBodyElectric }
    ];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    foreach (var sort in new[] { "newest", "popularity" })
    {
      Assert.Equal(new[] { guitars[0].Id, guitars[1].Id }.Order(), await Matches(Group("and", Condition("tunerMachineHeadId", tuner.Id)), sort: sort));
      Assert.Equal([guitars[0].Id], await Matches(Group("and",
        Condition("tunerMachineHeadId", tuner.Id), Condition("weightGrams", 3500, "lt"),
        Group("or", Condition("tunerGearRatio", 20m, "gte"), Condition("guitarType", (int)GuitarType.Classical))), sort: sort));
      Assert.Equal(new[] { guitars[2].Id, guitars[3].Id }.Order(), await Matches(Group("and", Condition("tunerMachineHeadId", tuner.Id, "ne")), sort: sort));
      Assert.Equal([guitars[3].Id], await Matches(Group("and", Condition("tunerMachineHeadId", null, "isNull")), sort: sort));
    }
    var detail = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitars[0].Id}", Ct));
    Assert.Equal("Gotoh510", detail.GetProperty("tunerMachineHead").GetProperty("name").GetString());
  }

  [Fact]
  public async Task Decimal_count_enum_boolean_material_grade_and_string_reference_filters_match_content_not_unknowns()
  {
    var material = new Material { Name = "Maple" };
    var grade = new MaterialConstructionGrade { Name = "AAA" };
    var strings = new StringSet { Name = "Factory set", Gauge = "10-46", WrapMaterial = "Nickel" };
    var shape = new GuitarBodyShape { Name = "Offset" };
    var bracing = new GuitarBracingType { Name = "X" };
    var match = new Guitar
    {
      Name = "Documented guitar",
      GuitarType = GuitarType.HollowOrSemiHollowElectric,
      BodyConstruction = GuitarBodyConstruction.SemiHollow,
      GuitarBodyShape = shape,
      GuitarBracingType = bracing,
      NumberOfStrings = 7,
      NumberOfFrets = 24,
      WeightGrams = 3150,
      ScaleLength = 648.125m,
      NutWidthMm = 43.125m,
      NeckJoint = GuitarNeckJoint.SetNeck,
      FingerboardRadiusType = FingerboardRadiusType.Compound,
      FingerboardRadiusMm = 254.125m,
      FingerboardEndRadiusMm = 355.625m,
      TunerGearRatio = 21.5m,
      IsLeftHanded = true,
      LockingTuners = true,
      HasVibrato = false,
      BridgeStringLocking = false,
      NutStringLocking = true,
      SupportsCoilSplitting = true,
      SupportsCoilTapping = false,
      HasOnboardPreamp = true,
      TopMaterial = material,
      TopMaterialConstructionGrade = grade,
      BridgeMaterial = material,
      BridgeMaterialConstructionGrade = grade,
      StringSet = strings
    };
    var unknown = new Guitar { Name = "Unknown specifications", GuitarType = GuitarType.Acoustic };
    var fretless = new Guitar { Name = "Fretless", GuitarType = GuitarType.SolidBodyElectric, NumberOfFrets = 0, ScaleLength = 648m, BodyMaterial = material };
    await InDatabase(async db => { db.Guitars.AddRange(match, unknown, fretless); await db.SaveChangesAsync(Ct); });
    object[][] groups =
    [
      [Condition("numberOfStrings", 6, "gt"), Condition("numberOfFrets", 24, "gte"), Condition("weightGrams", 3150, "lte"),
        Condition("scaleLength", 648.1m, "gt"), Condition("nutWidthMm", 43.125m),
        Condition("fingerboardRadiusMm", 254m, "gt"), Condition("fingerboardEndRadiusMm", 356m, "lt"), Condition("tunerGearRatio", 21.5m)],
      [Condition("guitarType", (int)GuitarType.HollowOrSemiHollowElectric), Condition("bodyConstruction", (int)GuitarBodyConstruction.SemiHollow),
        Condition("neckJoint", (int)GuitarNeckJoint.SetNeck), Condition("fingerboardRadiusType", (int)FingerboardRadiusType.Compound),
        Condition("guitarBodyShapeId", shape.Id), Condition("guitarBracingTypeId", bracing.Id)],
      [Condition("isLeftHanded", true), Condition("lockingTuners", true), Condition("hasVibrato", false), Condition("bridgeStringLocking", false),
        Condition("nutStringLocking", true), Condition("supportsCoilSplitting", true), Condition("supportsCoilTapping", false), Condition("hasOnboardPreamp", true)],
      [Condition("topMaterialId", material.Id), Condition("topMaterialConstructionGradeId", grade.Id),
        Condition("bridgeMaterialId", material.Id), Condition("bridgeMaterialConstructionGradeId", grade.Id), Condition("stringSetId", strings.Id)]
    ];
    foreach (var conditions in groups)
      Assert.Equal([match.Id], await Matches(Group("and", conditions)));
    Assert.Equal([fretless.Id], await Matches(Group("and", Condition("numberOfFrets", 0), Condition("bodyMaterialId", material.Id))));
    Assert.Equal(new[] { unknown.Id, fretless.Id }.Order(), await Matches(Group("and", Condition("lockingTuners", true, "ne"))));
    Assert.Equal([unknown.Id], await Matches(Group("and", Condition("scaleLength", null, "isNull"))));
    Assert.Equal(new[] { match.Id, fretless.Id }.Order(), await Matches(Group("and", Condition("scaleLength", null, "isNotNull"))));
  }

  [Fact]
  public async Task Pickup_product_position_technology_coil_power_and_brand_correlate_on_one_installation_in_nested_groups()
  {
    var brand = new Brand { Name = "Pickup brand" };
    var magnetic = new Pickup
    {
      Name = "Magnetic passive",
      Brand = brand,
      SensingTechnologies = [PickupSensingTechnology.Magnetic],
      MagneticCoilConstruction = MagneticCoilConstruction.Humbucker,
      PowerRequirement = PickupPowerRequirement.Passive
    };
    var piezo = new Pickup { Name = "Piezo active", SensingTechnologies = [PickupSensingTechnology.Piezo], PowerRequirement = PickupPowerRequirement.Active };
    var hybrid = new Pickup
    {
      Name = "Hybrid active",
      Brand = brand,
      SensingTechnologies = [PickupSensingTechnology.Magnetic, PickupSensingTechnology.Piezo],
      MagneticCoilConstruction = MagneticCoilConstruction.Humbucker,
      PowerRequirement = PickupPowerRequirement.Active
    };
    Guitar[] guitars =
    [
      new() { Name = "Split installations", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = magnetic, Position = PickupPosition.Neck }, new() { Ordinal = 1, Pickup = piezo, Position = PickupPosition.Bridge }] },
      new() { Name = "Correlated installation", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = hybrid, Position = PickupPosition.Bridge }] },
      new() { Name = "Other position", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = hybrid, Position = PickupPosition.Neck }, new() { Ordinal = 1, Pickup = piezo, Position = PickupPosition.Bridge }] },
      new() { Name = "No pickups", GuitarType = GuitarType.Acoustic },
      new() { Name = "Unknown product", GuitarType = GuitarType.Acoustic, Pickups = [
        new() { Ordinal = 0, PickupText = "Undocumented pickup", Position = PickupPosition.Bridge }] }
    ];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    foreach (var sort in new[] { "newest", "popularity" })
    {
      Assert.Equal([guitars[1].Id], await Matches(Group("and",
        Condition("pickupPosition", (int)PickupPosition.Bridge), Condition("pickupBrandId", brand.Id),
        Condition("pickupSensingTechnology", (int)PickupSensingTechnology.Magnetic),
        Condition("pickupMagneticCoilConstruction", (int)MagneticCoilConstruction.Humbucker),
        Condition("pickupPowerRequirement", (int)PickupPowerRequirement.Active)), sort: sort));
      Assert.Equal([guitars[1].Id], await Matches(Group("and", Condition("pickupId", hybrid.Id),
        Group("or", Condition("pickupPosition", (int)PickupPosition.Bridge), Condition("pickupPosition", (int)PickupPosition.Soundhole))), sort: sort));
      Assert.Equal(new[] { guitars[0].Id, guitars[3].Id, guitars[4].Id }.Order(), await Matches(Group("and",
        Condition("pickupId", hybrid.Id, "ne")), sort: sort));
      Assert.Equal(new[] { guitars[3].Id, guitars[4].Id }.Order(), await Matches(Group("and",
        Condition("pickupId", null, "isNull")), sort: sort));
    }
    Assert.Equal([guitars[1].Id], await Matches(Group("and", Condition("pickupId", hybrid.Id),
      Group("or", Group("and", Condition("pickupPosition", (int)PickupPosition.Bridge),
        Condition("pickupSensingTechnology", (int)PickupSensingTechnology.Piezo)),
        Condition("pickupPosition", (int)PickupPosition.Soundhole)))));
    Assert.Equal([guitars[1].Id], await Matches(Group("and", Condition("pickupId", hybrid.Id),
      Group("or", Condition("guitarType", (int)GuitarType.Acoustic), Condition("pickupPosition", (int)PickupPosition.Bridge)))));
  }

  [Fact]
  public async Task Product_directories_filter_structured_fields_and_preserve_combined_name_search_and_order()
  {
    var brand = new Brand { Name = "Factory" };
    Pickup[] pickups =
    [
      new() { Name = "Alpha", Brand = brand, SensingTechnologies = [PickupSensingTechnology.Magnetic, PickupSensingTechnology.Piezo],
        MagneticCoilConstruction = MagneticCoilConstruction.Humbucker, PowerRequirement = PickupPowerRequirement.Active },
      new() { Name = "Beta", Brand = brand, SensingTechnologies = [PickupSensingTechnology.Piezo], PowerRequirement = PickupPowerRequirement.Passive },
      new() { Name = "Unknown" }
    ];
    StringSet[] sets = [new() { Name = "A set", Brand = brand, Gauge = "10-46", WrapMaterial = "Nickel" }, new() { Name = "Other" }];
    await InDatabase(async db => { db.Pickups.AddRange(pickups); db.StringSets.AddRange(sets); await db.SaveChangesAsync(Ct); });
    Assert.Equal([pickups[0].Id], await Matches(Group("and", Condition("brandId", brand.Id),
      Condition("sensingTechnology", (int)PickupSensingTechnology.Magnetic),
      Condition("magneticCoilConstruction", (int)MagneticCoilConstruction.Humbucker),
      Condition("powerRequirement", (int)PickupPowerRequirement.Active)), "pickups"));
    Assert.Equal(new[] { pickups[1].Id, pickups[2].Id }.Order(), await Matches(Group("and",
      Condition("sensingTechnology", (int)PickupSensingTechnology.Magnetic, "ne")), "pickups"));
    Assert.Equal([pickups[2].Id], await Matches(Group("and", Condition("sensingTechnology", null, "isNull")), "pickups"));
    Assert.Equal([sets[0].Id], await Matches(Group("and", Condition("brandId", brand.Id)), "string-sets"));
    var filter = Uri.EscapeDataString(JsonSerializer.Serialize(Group("and", Condition("brandId", brand.Id))));
    var records = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/pickups?name=Factory&filters={filter}&pageSize=1", Ct));
    Assert.Equal(pickups[1].Id, Assert.Single(records).GetProperty("id").GetInt32());
    var second = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/pickups?name=Factory&filters={filter}&pageSize=1&page=2", Ct));
    Assert.Equal(pickups[0].Id, Assert.Single(second).GetProperty("id").GetInt32());
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Scalar_negation_preserves_pickup_correlation_inside_nested_groups(bool unknownNeck)
  {
    var selected = new Pickup { Name = "Selected pickup" };
    var other = new Pickup { Name = "Other pickup" };
    Guitar[] guitars =
    [
      new() { Name = "Split positions", GuitarType = GuitarType.SolidBodyElectric, NeckJoint = GuitarNeckJoint.BoltOn,
        Pickups = [new() { Ordinal = 0, Pickup = selected, Position = PickupPosition.Neck }, new() { Ordinal = 1, Pickup = other, Position = PickupPosition.Bridge }] },
      new() { Name = "Matching position", GuitarType = GuitarType.SolidBodyElectric, NeckJoint = GuitarNeckJoint.BoltOn,
        Pickups = [new() { Ordinal = 0, Pickup = selected, Position = PickupPosition.Bridge }] },
      new() { Name = "Matching scalar", GuitarType = GuitarType.Acoustic,
        Pickups = [new() { Ordinal = 0, Pickup = selected, Position = PickupPosition.Neck }] },
    ];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    var scalar = unknownNeck
      ? Condition("neckJoint", null, "isNull")
      : Condition("guitarType", (int)GuitarType.SolidBodyElectric, "ne");
    var group = Group("and", Condition("pickupId", selected.Id),
      Group("or", scalar, Condition("pickupPosition", (int)PickupPosition.Bridge)));
    foreach (var sort in new[] { "newest", "popularity" })
      Assert.Equal(new[] { guitars[1].Id, guitars[2].Id }.Order(), await Matches(group, sort: sort));
  }

  [Fact]
  public async Task Existing_guitarist_relationship_filters_match_independent_links_and_preserve_nested_logic()
  {
    var first = new Guitar { Name = "First guitar", GuitarType = GuitarType.Acoustic };
    var second = new Guitar { Name = "Second guitar", GuitarType = GuitarType.SolidBodyElectric };
    var brand = new Brand { Name = "Endorsed brand" };
    var luthier = new Luthier { Name = "Builder" };
    var complete = new Guitarist
    {
      Name = "Both guitars",
      Guitars = [new() { Guitar = first }, new() { Guitar = second }],
      Brands = [new() { Brand = brand }],
      Luthiers = [new() { Luthier = luthier }]
    };
    var partial = new Guitarist { Name = "One guitar", Guitars = [new() { Guitar = first }] };
    var unknown = new Guitarist { Name = "No links" };
    await InDatabase(async db => { db.Guitarists.AddRange(complete, partial, unknown); await db.SaveChangesAsync(Ct); });
    Assert.Equal([complete.Id], await Matches(Group("and", Condition("guitarId", first.Id), Condition("guitarId", second.Id),
      Group("or", Condition("brandId", brand.Id), Condition("luthierId", luthier.Id))), "guitarists"));
    Assert.Equal(new[] { partial.Id, unknown.Id }.Order(), await Matches(Group("and", Condition("guitarId", second.Id, "ne")), "guitarists"));
  }

  [Theory]
  [InlineData("numberOfStrings", "1.5", "eq")]
  [InlineData("guitarType", "0", "eq")]
  [InlineData("lockingTuners", "1", "eq")]
  [InlineData("pickupId", "0", "eq")]
  [InlineData("scaleLength", "null", "gt")]
  [InlineData("brandId", "1", "gt")]
  [InlineData("scaleLength", "1", "isNull")]
  public async Task Invalid_structured_values_or_comparisons_are_rejected(string field, string value, string comparison)
  {
    var filter = Uri.EscapeDataString($$"""{"operator":"and","items":[{"field":"{{field}}","value":{{value}},"comparison":"{{comparison}}"}]}""");
    await Status(await Anonymous.GetAsync($"/api/guitars?filters={filter}", Ct), HttpStatusCode.BadRequest);
  }
}
