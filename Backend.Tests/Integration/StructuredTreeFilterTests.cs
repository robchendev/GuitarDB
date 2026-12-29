using System.Net;
using System.Diagnostics;
using System.Text.Json;
using Backend.Common;
using Backend.Common.Params;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class StructuredTreeFilterTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static object Condition(string field, object? value, string comparison = "eq")
    => new { field, value, comparison };
  private static object Group(string operation, params object[] items) => new { @operator = operation, items };
  private static object Category(string key, string operation, bool excluded, params object[] items)
    => new { @operator = operation, fieldset = key, excluded, items };

  private async Task<int[]> Matches(object group, string directory = "guitars", string sort = "newest")
  {
    var filter = CompactFilters.Encode(group);
    var records = await Read<JsonElement[]>(await Anonymous.GetAsync(
      $"/api/{directory}?pageSize=50&sort={sort}&filters={filter}", Ct));
    return records.Select(record => record.GetProperty("id").GetInt32()).Order().ToArray();
  }

  private async Task<(Pickup First, Pickup Second, Guitar[] Guitars)> PickupGuitars()
  {
    var first = new Pickup { Name = "First pickup" };
    var second = new Pickup { Name = "Second pickup" };
    Guitar[] guitars =
    [
      new() { Name = "Both pickups", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = first, Position = PickupPosition.Neck },
        new() { Ordinal = 1, Pickup = second, Position = PickupPosition.Bridge }] },
      new() { Name = "First only", GuitarType = GuitarType.Acoustic, Pickups = [
        new() { Ordinal = 0, Pickup = first, Position = PickupPosition.Neck }] },
      new() { Name = "Second only", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = second, Position = PickupPosition.Bridge }] },
      new() { Name = "No pickups", GuitarType = GuitarType.Acoustic }
    ];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    return (first, second, guitars);
  }

  [Theory]
  [InlineData("newest")]
  [InlineData("popularity")]
  public async Task Pickup_AND_matches_the_guitar_containing_both_products(string sort)
  {
    var (first, second, guitars) = await PickupGuitars();
    var group = Group("and", Condition("pickupId", first.Id), Condition("pickupId", second.Id));
    Assert.Equal([guitars[0].Id], await Matches(group, sort: sort));
  }

  [Fact]
  public async Task Nested_pickup_AND_OR_groups_match_independent_installations_and_scalar_conditions()
  {
    var (first, second, guitars) = await PickupGuitars();
    var group = Group("and", Condition("pickupId", first.Id),
      Group("or", Group("and", Condition("pickupId", second.Id), Condition("pickupPosition", (int)PickupPosition.Bridge)),
        Condition("guitarType", (int)GuitarType.SolidBodyElectric, "ne")));
    Assert.Equal(new[] { guitars[0].Id, guitars[1].Id }.Order(), await Matches(group));
  }

  [Fact]
  public async Task Negative_pickup_conditions_exclude_the_product_from_the_whole_guitar()
  {
    var (first, second, guitars) = await PickupGuitars();
    Assert.Equal([guitars[1].Id], await Matches(Group("and",
      Condition("pickupId", first.Id), Condition("pickupId", second.Id, "ne"))));
    Assert.Equal(new[] { guitars[1].Id, guitars[3].Id }.Order(), await Matches(Group("and", Condition("pickupId", second.Id, "ne"))));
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
    Assert.Equal([sets[0].Id], await Matches(Group("and", Condition("brandId", brand.Id)), "string-sets"));
    var filter = CompactFilters.Encode(Group("and", Condition("brandId", brand.Id)));
    var records = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/pickups?name=Factory&filters={filter}&pageSize=1", Ct));
    Assert.Equal(pickups[1].Id, Assert.Single(records).GetProperty("id").GetInt32());
    var second = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/pickups?name=Factory&filters={filter}&pageSize=1&page=2", Ct));
    Assert.Equal(pickups[0].Id, Assert.Single(second).GetProperty("id").GetInt32());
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

  [Fact]
  public async Task Scoped_pickup_criteria_match_one_mount_and_support_hybrid_technologies_and_whole_scope_exclusion()
  {
    var hybrid = new Pickup
    {
      Name = "Hybrid",
      PowerRequirement = PickupPowerRequirement.Passive,
      SensingTechnologies = [PickupSensingTechnology.Magnetic, PickupSensingTechnology.Piezo]
    };
    var magnetic = new Pickup
    {
      Name = "Magnetic",
      PowerRequirement = PickupPowerRequirement.Passive,
      SensingTechnologies = [PickupSensingTechnology.Magnetic]
    };
    var piezo = new Pickup { Name = "Piezo", SensingTechnologies = [PickupSensingTechnology.Piezo] };
    Guitar[] guitars =
    [
      new() { Name = "Same mount", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = hybrid, Position = PickupPosition.Bridge }] },
      new() { Name = "Split mounts", GuitarType = GuitarType.SolidBodyElectric, Pickups = [
        new() { Ordinal = 0, Pickup = magnetic, Position = PickupPosition.Bridge },
        new() { Ordinal = 1, Pickup = piezo, Position = PickupPosition.Neck }] },
      new() { Name = "Unknown product", GuitarType = GuitarType.Acoustic, Pickups = [
        new() { Ordinal = 0, PickupText = "Unidentified", Position = PickupPosition.Bridge }] },
      new() { Name = "Empty", GuitarType = GuitarType.Acoustic }
    ];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    var criteria = Group("and", Condition("pickupPosition", (int)PickupPosition.Bridge),
      Condition("pickupSensingTechnology", (int)PickupSensingTechnology.Magnetic),
      Condition("pickupSensingTechnology", (int)PickupSensingTechnology.Piezo),
      Condition("pickupPowerRequirement", (int)PickupPowerRequirement.Passive));
    var scoped = Group("and", Condition("pickupId", criteria));
    var clock = Stopwatch.StartNew();
    Assert.Equal([guitars[0].Id], await Matches(scoped));
    TestContext.Current.TestOutputHelper!.WriteLine($"Scoped API end-to-end: {clock.Elapsed.TotalMilliseconds:F3} ms");
    clock.Restart();
    Assert.Equal(new[] { guitars[0].Id, guitars[1].Id }.Order(), await Matches(criteria));
    TestContext.Current.TestOutputHelper!.WriteLine($"Flat API end-to-end: {clock.Elapsed.TotalMilliseconds:F3} ms");
    Assert.Equal(new[] { guitars[1].Id, guitars[2].Id, guitars[3].Id }.Order(),
      await Matches(Group("and", Condition("pickupId", criteria, "ne"))));
    var nullablePosition = Group("and", Condition("pickupId", Group("and",
      Condition("pickupPosition", (int)PickupPosition.Bridge), Condition("pickupId", hybrid.Id, "ne"))));
    Assert.Equal(new[] { guitars[1].Id, guitars[2].Id }.Order(), await Matches(nullablePosition));
    await InDatabase(async db =>
    {
      var parameters = new GuitarSearchParams { Filters = FilterGroup.Parse(CompactFilters.Encode(scoped), null) };
      var query = FilterTreeQuery.ApplyScalarFilters(db, parameters, null);
      TestContext.Current.TestOutputHelper!.WriteLine($"Scoped SQL:\n{query.ToQueryString()}");
      clock.Restart();
      await query.Select(guitar => guitar.Id).ToArrayAsync(Ct);
      TestContext.Current.TestOutputHelper!.WriteLine($"Scoped EF end-to-end: {clock.Elapsed.TotalMilliseconds:F3} ms");
      parameters.Filters = FilterGroup.Parse(CompactFilters.Encode(criteria), null);
      query = FilterTreeQuery.ApplyScalarFilters(db, parameters, null);
      TestContext.Current.TestOutputHelper!.WriteLine($"Flat SQL:\n{query.ToQueryString()}");
      clock.Restart();
      await query.Select(guitar => guitar.Id).ToArrayAsync(Ct);
      TestContext.Current.TestOutputHelper!.WriteLine($"Flat EF end-to-end: {clock.Elapsed.TotalMilliseconds:F3} ms");
    });
  }

  [Fact]
  public async Task Generic_categories_preserve_independent_and_same_mount_conditions_and_negate_the_whole_group()
  {
    var (first, second, guitars) = await PickupGuitars();
    var sameMount = Condition("pickupId", Group("and",
      Condition("pickupId", second.Id), Condition("pickupPosition", (int)PickupPosition.Bridge)));
    var positive = Category("electronics", "and", false, sameMount);
    Assert.Equal(new[] { guitars[0].Id, guitars[2].Id }.Order(), await Matches(Group("and", positive)));
    Assert.Equal(await Matches(Group("and", sameMount)), await Matches(Group("and",
      Category("body", "and", false, sameMount))));
    Assert.Equal(new[] { guitars[1].Id, guitars[3].Id }.Order(), await Matches(Group("and",
      Category("electronics", "and", true, sameMount))));
    var independent = Category("electronics", "and", false,
      Condition("pickupId", first.Id), Condition("pickupPosition", (int)PickupPosition.Bridge));
    Assert.Equal([guitars[0].Id], await Matches(Group("and", independent)));
    var repeated = Category("electronics", "or", false,
      Condition("pickupId", first.Id), Condition("pickupId", first.Id));
    Assert.Equal(new[] { guitars[0].Id, guitars[1].Id }.Order(), await Matches(Group("and", repeated)));
    Assert.Equal(guitars.Select(guitar => guitar.Id).Order(), await Matches(Group("and",
      Category("hardware", "or", true))));
  }

  [Fact]
  public async Task Linked_guitar_category_and_nested_references_accept_four_levels_and_reject_five()
  {
    var brand = new Brand { Name = "Tuner brand" };
    var guitar = new Guitar
    {
      Name = "Linked guitar",
      GuitarType = GuitarType.Acoustic,
      TunerMachineHead = new TunerMachineHead { Name = "Tuner", Brand = brand }
    };
    var guitarist = new Guitarist { Name = "Linked guitarist", Guitars = [new() { Guitar = guitar }] };
    await InDatabase(async db => { db.Guitarists.Add(guitarist); await db.SaveChangesAsync(Ct); });
    var brandScope = Condition("brandId", Group("and", Condition("brandId", brand.Id)));
    var hardware = Category("hardware", "and", false,
      Condition("tunerMachineHeadId", Group("and", brandScope)));
    var four = Group("and", Condition("guitarId", Group("and", hardware)));
    Assert.Equal([guitarist.Id], await Matches(four, "guitarists"));
    var five = Group("and", four);
    await Status(await Anonymous.GetAsync($"/api/guitarists?filters={CompactFilters.Encode(five)}", Ct),
      HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Fieldset_exclusion_negates_the_whole_branch_including_partial_and_missing_part_values()
  {
    var spruce = new Material { Name = "Spruce" };
    var rosewood = new Material { Name = "Rosewood" };
    var solid = new MaterialConstructionGrade { Name = "Solid" };
    var laminate = new MaterialConstructionGrade { Name = "Laminate" };
    Guitar[] guitars =
    [
      new() { Name = "Both match", GuitarType = GuitarType.Acoustic, TopMaterial = spruce, TopMaterialConstructionGrade = solid },
      new() { Name = "Only material matches", GuitarType = GuitarType.Acoustic, TopMaterial = spruce, TopMaterialConstructionGrade = laminate },
      new() { Name = "Only grade matches", GuitarType = GuitarType.Acoustic, TopMaterial = rosewood, TopMaterialConstructionGrade = solid },
      new() { Name = "Missing grade", GuitarType = GuitarType.Acoustic, TopMaterial = spruce },
      new() { Name = "Missing part", GuitarType = GuitarType.Acoustic }
    ];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    var negativeTop = new
    {
      @operator = "and",
      fieldset = "topMaterial",
      excluded = true,
      items = new[] { Condition("topMaterialId", spruce.Id), Condition("topMaterialConstructionGradeId", solid.Id) }
    };
    Assert.Equal(guitars.Skip(1).Select(guitar => guitar.Id).Order(), await Matches(Group("and", negativeTop)));
    var doubleNegative = new
    {
      @operator = "and",
      fieldset = "materials",
      excluded = true,
      items = new[] { negativeTop }
    };
    Assert.Equal([guitars[0].Id], await Matches(Group("and", doubleNegative)));
    var negativeOr = new
    {
      @operator = "or",
      fieldset = "topMaterial",
      excluded = true,
      items = new[] { Condition("topMaterialId", spruce.Id), Condition("topMaterialConstructionGradeId", solid.Id) }
    };
    Assert.Equal([guitars[4].Id], await Matches(Group("and", negativeOr)));
  }

  [Fact]
  public async Task Negative_empty_fieldsets_are_ineffective_in_both_root_operators_and_nested_branches()
  {
    Guitar[] guitars = [new() { Name = "Acoustic", GuitarType = GuitarType.Acoustic },
      new() { Name = "Electric", GuitarType = GuitarType.SolidBodyElectric }];
    await InDatabase(async db => { db.Guitars.AddRange(guitars); await db.SaveChangesAsync(Ct); });
    var emptyTop = new { @operator = "and", fieldset = "topMaterial", excluded = true, items = Array.Empty<object>() };
    var nested = new { @operator = "or", fieldset = "materials", excluded = true, items = new[] { emptyTop } };
    foreach (var empty in new object[] { emptyTop, nested })
    {
      Assert.Equal(guitars.Select(guitar => guitar.Id).Order(), await Matches(Group("and", empty)));
      Assert.Equal([guitars[0].Id], await Matches(Group("or", empty, Condition("guitarType", (int)GuitarType.Acoustic))));
    }
  }

  [Fact]
  public async Task Empty_scopes_are_ignored_for_both_comparisons_and_inside_OR_groups()
  {
    var (_, _, guitars) = await PickupGuitars();
    var baseline = guitars.Select(guitar => guitar.Id).Order().ToArray();
    var acoustic = new[] { guitars[1].Id, guitars[3].Id }.Order().ToArray();
    object[] emptyPayloads =
    [
      Group("and"),
      Group("or", Group("and", Group("or"))),
      Group("and", Condition("pickupBrandId", Group("and")))
    ];
    foreach (var comparison in new[] { "eq", "ne" })
    {
      foreach (var payload in emptyPayloads)
      {
        var scope = Condition("pickupId", payload, comparison);
        Assert.Equal(baseline, await Matches(Group("and", scope)));
        Assert.Equal(acoustic, await Matches(Group("or", scope,
          Condition("guitarType", (int)GuitarType.Acoustic))));
      }
    }
    Assert.Equal(baseline, await Matches(Group("and", Condition("brandId", Group("and"), "ne"))));
  }

  [Fact]
  public async Task Nested_reference_scopes_and_material_fieldsets_filter_the_related_guitar_and_product()
  {
    var brand = new Brand { Name = "US brand", Country = new Country { Id = "US", Name = "United States" } };
    var other = new Brand { Name = "Other brand" };
    var material = new Material { Name = "Spruce" };
    var grade = new MaterialConstructionGrade { Name = "Solid" };
    var tuner = new TunerMachineHead { Name = "Matching tuner", Brand = brand };
    var pickup = new Pickup { Name = "Matching pickup", Brand = brand };
    Guitar[] guitars =
    [
      new() { Name = "Match", GuitarType = GuitarType.Acoustic, Brand = brand, TunerMachineHead = tuner,
        TopMaterial = material, TopMaterialConstructionGrade = grade, Pickups = [new() { Ordinal = 0, Pickup = pickup }] },
      new() { Name = "Missing grade", GuitarType = GuitarType.Acoustic, Brand = other, TopMaterial = material,
        Pickups = [new() { Ordinal = 0, Pickup = new Pickup { Name = "Other", Brand = other } }] },
      new() { Name = "Unknown", GuitarType = GuitarType.Acoustic }
    ];
    var guitarist = new Guitarist { Name = "Matching guitarist", Guitars = [new() { Guitar = guitars[0] }] };
    var unknown = new Guitarist { Name = "No guitars" };
    await InDatabase(async db => { db.Guitars.AddRange(guitars); db.Guitarists.AddRange(guitarist, unknown); await db.SaveChangesAsync(Ct); });
    var materials = new
    {
      @operator = "and",
      fieldset = "materials",
      items = new object[] {
      new { @operator = "and", fieldset = "topMaterial", items = new[] {
        Condition("topMaterialId", material.Id), Condition("topMaterialConstructionGradeId", grade.Id) } } }
    };
    var brandScope = Condition("brandId", Group("and", Condition("brandId", brand.Id), Condition("countryId", "US")));
    Assert.Equal([guitars[0].Id], await Matches(Group("and", brandScope, materials)));
    Assert.Equal([guitarist.Id], await Matches(Group("and",
      Condition("guitarId", Group("and", Condition("guitarId", guitars[0].Id), brandScope, materials))), "guitarists"));
    Assert.Equal([guitars[0].Id], await Matches(Group("and",
      Condition("tunerMachineHeadId", Group("and", Condition("tunerMachineHeadId", tuner.Id), brandScope)))));
    Assert.Equal([guitars[0].Id], await Matches(Group("and",
      Condition("pickupBrandId", Group("and", Condition("countryId", "US"))))));
    Assert.Equal([guitars[0].Id], await Matches(Group("and",
      Condition("pickupId", Group("and", Condition("pickupBrandId", Group("and", Condition("brandId", brand.Id))))))));
    Assert.Equal([pickup.Id], await Matches(Group("and", brandScope), "pickups"));
    Assert.Equal([tuner.Id], await Matches(Group("and", brandScope), "tuner-machine-heads"));
    Assert.Equal(new[] { guitars[1].Id, guitars[2].Id }.Order(), await Matches(Group("and",
      Condition("brandId", Group("and", Condition("countryId", "US")), "ne"))));
  }

  [Theory]
  [InlineData("numberOfStrings", "1.5", "eq")]
  [InlineData("guitarType", "0", "eq")]
  [InlineData("lockingTuners", "1", "eq")]
  [InlineData("pickupId", "0", "eq")]
  [InlineData("scaleLength", "null", "gt")]
  [InlineData("brandId", "1", "gt")]
  public async Task Invalid_structured_values_or_comparisons_are_rejected(string field, string value, string comparison)
  {
    var filter = CompactFilters.Encode(Group("and", Condition(field, JsonSerializer.Deserialize<JsonElement>(value), comparison)));
    await Status(await Anonymous.GetAsync($"/api/guitars?filters={filter}", Ct), HttpStatusCode.BadRequest);
  }
}
