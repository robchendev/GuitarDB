using System.ComponentModel.DataAnnotations;
using Backend.Entities;
using Backend.Enums;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Common.Params;

public abstract class PaginationParams
{
  [Range(1, int.MaxValue)]
  public int Page { get; set; } = 1;

  [Range(1, 50)]
  public int PageSize { get; set; } = 10;
}

public class EntityDirectoryParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public virtual string? Name { get; set; }
}

public abstract class DirectorySearchParams<TEntity> : EntityDirectoryParams, IValidatableObject
{
  [ModelBinder(BinderType = typeof(FilterTreeBinder))]
  public FilterGroup? Filters { get; set; }
  internal abstract IReadOnlyDictionary<string, FilterRule> FilterFields { get; }
  internal abstract string DirectoryName { get; }

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Filters is not { } group)
      yield break;

    foreach (var condition in group.Conditions())
    {
      if (!FilterFields.TryGetValue(condition.Field, out var rule))
        yield return new ValidationResult($"'{condition.Field}' is not a filter for {DirectoryName}.", [nameof(Filters)]);
      else if (!rule.IsValid(condition))
        yield return new ValidationResult($"Invalid value for the '{condition.Field}' filter.", [nameof(Filters)]);
    }
  }
}

public class GuitarSearchParams : DirectorySearchParams<Guitar>
{
  [AllowedValues("newest", "popularity")]
  public string Sort { get; set; } = "newest";

  internal override string DirectoryName => "guitars";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["soundProfile"] = FilterTreeQuery.SoundProfile(),
      ["reviewCount"] = FilterTreeQuery.ReviewCount(),
      ["brandId"] = FilterTreeQuery.ById("brand_id"),
      ["luthierId"] = FilterTreeQuery.ById("luthier_id"),
      ["countryId"] = FilterTreeQuery.ByCountry(),
      ["guitarType"] = FilterTreeQuery.Enum<GuitarType>("guitar_type"),
      ["bodyConstruction"] = FilterTreeQuery.Enum<GuitarBodyConstruction>("body_construction"),
      ["numberOfStrings"] = FilterTreeQuery.Number("number_of_strings", integer: true),
      ["numberOfFrets"] = FilterTreeQuery.Number("number_of_frets", integer: true),
      ["weightGrams"] = FilterTreeQuery.Number("weight_grams", integer: true),
      ["scaleLength"] = FilterTreeQuery.Number("scale_length"),
      ["nutWidthMm"] = FilterTreeQuery.Number("nut_width_mm"),
      ["fingerboardRadiusMm"] = FilterTreeQuery.Number("fingerboard_radius_mm"),
      ["fingerboardEndRadiusMm"] = FilterTreeQuery.Number("fingerboard_end_radius_mm"),
      ["tunerGearRatio"] = FilterTreeQuery.Number("tuner_gear_ratio"),
      ["isLeftHanded"] = FilterTreeQuery.Boolean("is_left_handed"),
      ["neckJoint"] = FilterTreeQuery.Enum<GuitarNeckJoint>("neck_joint"),
      ["fingerboardRadiusType"] = FilterTreeQuery.Enum<FingerboardRadiusType>("fingerboard_radius_type"),
      ["lockingTuners"] = FilterTreeQuery.Boolean("locking_tuners"),
      ["hasVibrato"] = FilterTreeQuery.Boolean("has_vibrato"),
      ["bridgeStringLocking"] = FilterTreeQuery.Boolean("bridge_string_locking"),
      ["nutStringLocking"] = FilterTreeQuery.Boolean("nut_string_locking"),
      ["supportsCoilSplitting"] = FilterTreeQuery.Boolean("supports_coil_splitting"),
      ["supportsCoilTapping"] = FilterTreeQuery.Boolean("supports_coil_tapping"),
      ["hasOnboardPreamp"] = FilterTreeQuery.Boolean("has_onboard_preamp"),
      ["stringSetId"] = FilterTreeQuery.ById("string_set_id"),
      ["tunerMachineHeadId"] = FilterTreeQuery.ById("tuner_machine_head_id"),
      ["pickupId"] = FilterTreeQuery.PickupId(),
      ["pickupPosition"] = FilterTreeQuery.PickupPosition(),
      ["pickupBrandId"] = FilterTreeQuery.PickupBrand(),
      ["pickupSensingTechnology"] = FilterTreeQuery.PickupTechnology(),
      ["pickupMagneticCoilConstruction"] = FilterTreeQuery.PickupCoil(),
      ["pickupPowerRequirement"] = FilterTreeQuery.PickupPower(),
      ["guitarBodyShapeId"] = FilterTreeQuery.ById("guitar_body_shape_id"),
      ["guitarBracingTypeId"] = FilterTreeQuery.ById("guitar_bracing_type_id"),
      ["topMaterialId"] = FilterTreeQuery.ById("top_material_id"),
      ["topMaterialConstructionGradeId"] = FilterTreeQuery.ById("top_material_construction_grade_id"),
      ["backMaterialId"] = FilterTreeQuery.ById("back_material_id"),
      ["backMaterialConstructionGradeId"] = FilterTreeQuery.ById("back_material_construction_grade_id"),
      ["sidesMaterialId"] = FilterTreeQuery.ById("sides_material_id"),
      ["sidesMaterialConstructionGradeId"] = FilterTreeQuery.ById("sides_material_construction_grade_id"),
      ["neckMaterialId"] = FilterTreeQuery.ById("neck_material_id"),
      ["neckMaterialConstructionGradeId"] = FilterTreeQuery.ById("neck_material_construction_grade_id"),
      ["fingerboardMaterialId"] = FilterTreeQuery.ById("fingerboard_material_id"),
      ["fingerboardMaterialConstructionGradeId"] = FilterTreeQuery.ById("fingerboard_material_construction_grade_id"),
      ["bridgeMaterialId"] = FilterTreeQuery.ById("bridge_material_id"),
      ["bridgeMaterialConstructionGradeId"] = FilterTreeQuery.ById("bridge_material_construction_grade_id"),
      ["bindingMaterialId"] = FilterTreeQuery.ById("binding_material_id"),
      ["saddleMaterialId"] = FilterTreeQuery.ById("saddle_material_id"),
      ["nutMaterialId"] = FilterTreeQuery.ById("nut_material_id"),
      ["bridgePinMaterialId"] = FilterTreeQuery.ById("bridge_pin_material_id"),
      ["bodyMaterialId"] = FilterTreeQuery.ById("body_material_id")
    };
}

public class PickupSearchParams : DirectorySearchParams<Pickup>
{
  internal override string DirectoryName => "pickups";
  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields = new Dictionary<string, FilterRule>
  {
    ["brandId"] = FilterTreeQuery.ById("brand_id"),
    ["sensingTechnology"] = FilterTreeQuery.SensingTechnology<Pickup>(p => p.SensingTechnologies),
    ["magneticCoilConstruction"] = FilterTreeQuery.Enum<MagneticCoilConstruction>("magnetic_coil_construction"),
    ["powerRequirement"] = FilterTreeQuery.Enum<PickupPowerRequirement>("power_requirement")
  };
}

public class StringSetSearchParams : DirectorySearchParams<StringSet>
{
  internal override string DirectoryName => "string_sets";
  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields = new Dictionary<string, FilterRule>
  {
    ["brandId"] = FilterTreeQuery.ById("brand_id")
  };
}

public class LuthierSearchParams : DirectorySearchParams<Luthier>
{
  internal override string DirectoryName => "luthiers";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry()
    };
}

public class BrandSearchParams : DirectorySearchParams<Brand>
{
  internal override string DirectoryName => "brands";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry()
    };
}

public class GuitaristSearchParams : DirectorySearchParams<Guitarist>
{
  internal override string DirectoryName => "guitarists";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry(),
      ["guitarId"] = FilterTreeQuery.ByGuitaristLink("guitarists_guitars"),
      ["brandId"] = FilterTreeQuery.ByGuitaristLink("guitarists_brands"),
      ["luthierId"] = FilterTreeQuery.ByGuitaristLink("guitarists_luthiers")
    };
}
