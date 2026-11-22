using System.ComponentModel.DataAnnotations;

namespace Backend.Common.Params;

public abstract class PaginationParams
{
  [Range(1, int.MaxValue)]
  public int Page { get; set; } = 1;

  [Range(1, 50)]
  public int PageSize { get; set; } = 10;
}

public enum CatalogFilterMatch
{
  All,
  Any
}

public class GuitarLookupParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }
}

public class GuitarSearchParams : GuitarLookupParams, IValidatableObject
{
  [Range(1, int.MaxValue)]
  public int? BrandId { get; set; }
  [Range(1, int.MaxValue)]
  public int? LuthierId { get; set; }

  [EnumDataType(typeof(CatalogFilterMatch))]
  public CatalogFilterMatch Match { get; set; } = CatalogFilterMatch.All;

  public GuitarFilterGroup? Filters { get; set; }

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Filters != null && (BrandId != null || LuthierId != null || Match != CatalogFilterMatch.All))
      yield return new ValidationResult("Use either a filter group or individual maker filters.", [nameof(Filters)]);
  }
}

public class LuthierSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }

  // TODO: country search
}

public class BrandSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }

  // TODO: country search
}

public class GuitaristSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100)]
  public string? Name { get; set; }
}
