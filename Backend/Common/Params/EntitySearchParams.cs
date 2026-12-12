using System.ComponentModel.DataAnnotations;
using Backend.Entities;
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
  public string? Name { get; set; }
}

public class CatalogLookupParams : EntityDirectoryParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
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
      else if (rule.ReadValue(condition.Value) is null)
        yield return new ValidationResult($"Invalid value for the '{condition.Field}' filter.", [nameof(Filters)]);
    }
  }
}

public class GuitarSearchParams : DirectorySearchParams<Guitar>
{
  internal override string DirectoryName => "guitars";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["brandId"] = FilterTreeQuery.ById("brand_id"),
      ["luthierId"] = FilterTreeQuery.ById("luthier_id"),
      ["countryId"] = FilterTreeQuery.ByCountry(),
      ["guitarBodyShapeId"] = FilterTreeQuery.ById("guitar_body_shape_id"),
      ["guitarBracingTypeId"] = FilterTreeQuery.ById("guitar_bracing_type_id"),
      ["topMaterialId"] = FilterTreeQuery.ById("top_material_id"),
      ["topMaterialConstructionId"] = FilterTreeQuery.ById("top_material_construction_id"),
      ["topMaterialGradeId"] = FilterTreeQuery.ById("top_material_grade_id"),
      ["backMaterialId"] = FilterTreeQuery.ById("back_material_id"),
      ["backMaterialConstructionId"] = FilterTreeQuery.ById("back_material_construction_id"),
      ["backMaterialGradeId"] = FilterTreeQuery.ById("back_material_grade_id"),
      ["sidesMaterialId"] = FilterTreeQuery.ById("sides_material_id"),
      ["sidesMaterialConstructionId"] = FilterTreeQuery.ById("sides_material_construction_id"),
      ["sidesMaterialGradeId"] = FilterTreeQuery.ById("sides_material_grade_id"),
      ["neckMaterialId"] = FilterTreeQuery.ById("neck_material_id"),
      ["neckMaterialConstructionId"] = FilterTreeQuery.ById("neck_material_construction_id"),
      ["neckMaterialGradeId"] = FilterTreeQuery.ById("neck_material_grade_id"),
      ["fingerboardMaterialId"] = FilterTreeQuery.ById("fingerboard_material_id"),
      ["fingerboardMaterialConstructionId"] = FilterTreeQuery.ById("fingerboard_material_construction_id"),
      ["fingerboardMaterialGradeId"] = FilterTreeQuery.ById("fingerboard_material_grade_id"),
      ["bridgeMaterialId"] = FilterTreeQuery.ById("bridge_material_id"),
      ["bridgeMaterialConstructionId"] = FilterTreeQuery.ById("bridge_material_construction_id"),
      ["bridgeMaterialGradeId"] = FilterTreeQuery.ById("bridge_material_grade_id"),
      ["bindingMaterialId"] = FilterTreeQuery.ById("binding_material_id"),
      ["saddleMaterialId"] = FilterTreeQuery.ById("saddle_material_id"),
      ["nutMaterialId"] = FilterTreeQuery.ById("nut_material_id"),
      ["bridgePinMaterialId"] = FilterTreeQuery.ById("bridge_pin_material_id")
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
      ["guitarId"] = FilterTreeQuery.ByGuitaristLink("guitarists_guitars", "guitar_id"),
      ["brandId"] = FilterTreeQuery.ByGuitaristLink("guitarists_brands", "brand_id"),
      ["luthierId"] = FilterTreeQuery.ByGuitaristLink("guitarists_luthiers", "luthier_id")
    };
}
