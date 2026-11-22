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
  internal abstract IReadOnlyDictionary<string, FilterRule<TEntity>> FilterFields { get; }
  protected abstract string DirectoryName { get; }

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Filters is not { } group)
      yield break;

    foreach (var condition in group.Conditions())
    {
      if (!FilterFields.TryGetValue(condition.Field, out var rule))
        yield return new ValidationResult($"'{condition.Field}' is not a filter for {DirectoryName}.", [nameof(Filters)]);
      else if (rule(condition.Value) is null)
        yield return new ValidationResult($"Invalid value for the '{condition.Field}' filter.", [nameof(Filters)]);
    }
  }
}

public class GuitarSearchParams : DirectorySearchParams<Guitar>
{
  protected override string DirectoryName => "guitars";

  internal override IReadOnlyDictionary<string, FilterRule<Guitar>> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule<Guitar>> Fields =
    new Dictionary<string, FilterRule<Guitar>>(StringComparer.Ordinal)
    {
      ["brandId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BrandId == id),
      ["luthierId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.LuthierId == id),
      ["topMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.TopMaterialId == id),
      ["topMaterialConstructionId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.TopMaterialConstructionId == id),
      ["topMaterialGradeId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.TopMaterialGradeId == id),
      ["backMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BackMaterialId == id),
      ["backMaterialConstructionId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BackMaterialConstructionId == id),
      ["backMaterialGradeId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BackMaterialGradeId == id),
      ["sidesMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.SidesMaterialId == id),
      ["sidesMaterialConstructionId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.SidesMaterialConstructionId == id),
      ["sidesMaterialGradeId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.SidesMaterialGradeId == id),
      ["neckMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.NeckMaterialId == id),
      ["neckMaterialConstructionId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.NeckMaterialConstructionId == id),
      ["neckMaterialGradeId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.NeckMaterialGradeId == id),
      ["fingerboardMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.FingerboardMaterialId == id),
      ["fingerboardMaterialConstructionId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.FingerboardMaterialConstructionId == id),
      ["fingerboardMaterialGradeId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.FingerboardMaterialGradeId == id),
      ["bridgeMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BridgeMaterialId == id),
      ["bridgeMaterialConstructionId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BridgeMaterialConstructionId == id),
      ["bridgeMaterialGradeId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BridgeMaterialGradeId == id),
      ["bindingMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BindingMaterialId == id),
      ["saddleMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.SaddleMaterialId == id),
      ["nutMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.NutMaterialId == id),
      ["bridgePinMaterialId"] = FilterTreeQuery.ById<Guitar>(id => guitar => guitar.BridgePinMaterialId == id)
    };
}

public class LuthierSearchParams : CatalogLookupParams
{
}

public class BrandSearchParams : DirectorySearchParams<Brand>
{
  protected override string DirectoryName => "brands";

  internal override IReadOnlyDictionary<string, FilterRule<Brand>> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule<Brand>> Fields =
    new Dictionary<string, FilterRule<Brand>>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry<Brand>(code => brand => brand.CountryId == code)
    };
}

public class GuitaristSearchParams : DirectorySearchParams<Guitarist>
{
  protected override string DirectoryName => "guitarists";

  internal override IReadOnlyDictionary<string, FilterRule<Guitarist>> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule<Guitarist>> Fields =
    new Dictionary<string, FilterRule<Guitarist>>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry<Guitarist>(code => guitarist => guitarist.CountryId == code),
      ["guitarId"] = FilterTreeQuery.ById<Guitarist>(id => guitarist => guitarist.Guitars.Any(link => link.GuitarId == id)),
      ["brandId"] = FilterTreeQuery.ById<Guitarist>(id => guitarist => guitarist.Brands.Any(link => link.BrandId == id)),
      ["luthierId"] = FilterTreeQuery.ById<Guitarist>(id => guitarist => guitarist.Luthiers.Any(link => link.LuthierId == id))
    };
}
