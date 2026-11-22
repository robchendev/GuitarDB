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

public abstract class CatalogSearchParams<TEntity> : EntityDirectoryParams, IValidatableObject
{
  [ModelBinder(BinderType = typeof(CatalogFilterBinder))]
  public CatalogFilterGroup? Filters { get; set; }
  internal abstract IReadOnlyDictionary<string, CatalogFilterRule<TEntity>> FilterFields { get; }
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

public class GuitarSearchParams : CatalogSearchParams<Guitar>
{
  protected override string DirectoryName => "guitars";

  internal override IReadOnlyDictionary<string, CatalogFilterRule<Guitar>> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, CatalogFilterRule<Guitar>> Fields =
    new Dictionary<string, CatalogFilterRule<Guitar>>(StringComparer.Ordinal)
    {
      ["brandId"] = CatalogFilterQuery.ById<Guitar>(id => guitar => guitar.BrandId == id),
      ["luthierId"] = CatalogFilterQuery.ById<Guitar>(id => guitar => guitar.LuthierId == id),
      ["topMaterialId"] = CatalogFilterQuery.ById<Guitar>(id => guitar => guitar.TopMaterialId == id),
      ["topMaterialGradeId"] = CatalogFilterQuery.ById<Guitar>(id => guitar => guitar.TopMaterialGradeId == id)
    };
}

public class LuthierSearchParams : CatalogLookupParams
{
}

public class BrandSearchParams : CatalogSearchParams<Brand>
{
  protected override string DirectoryName => "brands";

  internal override IReadOnlyDictionary<string, CatalogFilterRule<Brand>> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, CatalogFilterRule<Brand>> Fields =
    new Dictionary<string, CatalogFilterRule<Brand>>(StringComparer.Ordinal)
    {
      ["countryId"] = CatalogFilterQuery.ByCountry<Brand>(code => brand => brand.CountryId == code)
    };
}

public class GuitaristSearchParams : CatalogSearchParams<Guitarist>
{
  protected override string DirectoryName => "guitarists";

  internal override IReadOnlyDictionary<string, CatalogFilterRule<Guitarist>> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, CatalogFilterRule<Guitarist>> Fields =
    new Dictionary<string, CatalogFilterRule<Guitarist>>(StringComparer.Ordinal)
    {
      ["countryId"] = CatalogFilterQuery.ByCountry<Guitarist>(code => guitarist => guitarist.CountryId == code),
      ["guitarId"] = CatalogFilterQuery.ById<Guitarist>(id => guitarist => guitarist.Guitars.Any(link => link.GuitarId == id)),
      ["brandId"] = CatalogFilterQuery.ById<Guitarist>(id => guitarist => guitarist.Brands.Any(link => link.BrandId == id)),
      ["luthierId"] = CatalogFilterQuery.ById<Guitarist>(id => guitarist => guitarist.Luthiers.Any(link => link.LuthierId == id))
    };
}
