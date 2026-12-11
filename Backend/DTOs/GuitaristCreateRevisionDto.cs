using System.ComponentModel.DataAnnotations;
using Backend.DTOs.Abstract;
using Backend.Enums;

namespace Backend.DTOs;

public class GuitaristCreateRevisionDto : BaseRevisionDto, IValidatableObject
{
  [Required(AllowEmptyStrings = true), MaxLength(100)]
  public required string Name { get; set; }

  [MaxLength(2000)]
  public string? Description { get; set; }

  [MinLength(2), MaxLength(2)]
  public string? CountryId { get; set; }

  [EnumDataType(typeof(Gender))]
  public Gender? Gender { get; set; }

  [Required, MaxLength(10)]
  public List<string> Websites { get; set; } = [];

  [Required, MaxLength(100)]
  public List<GuitaristPlatformDto> Platforms { get; set; } = [];

  [Required]
  public List<GuitaristGuitarInput> Guitars { get; set; } = [];

  [Required]
  public List<GuitaristBrandInput> Brands { get; set; } = [];

  [Required]
  public List<GuitaristLuthierInput> Luthiers { get; set; } = [];

  [Required]
  public List<GuitaristPendingGuitarInput> PendingGuitars { get; set; } = [];
  [Required]
  public List<GuitaristPendingAffiliationInput> PendingBrands { get; set; } = [];
  [Required]
  public List<GuitaristPendingAffiliationInput> PendingLuthiers { get; set; } = [];

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Guitars == null || Brands == null || Luthiers == null
      || PendingGuitars == null || PendingBrands == null || PendingLuthiers == null)
      yield break;
    if (PendingGuitars.Any(g => g is null) || PendingBrands.Any(g => g is null) || PendingLuthiers.Any(g => g is null)
      || Guitars.Any(g => g is null) || Brands.Any(g => g is null) || Luthiers.Any(g => g is null))
    {
      yield return new ValidationResult("Relationship collections cannot contain null links.");
      yield break;
    }
    if (PendingGuitars.Any(g => g.RevisionId <= 0)
      || PendingGuitars.Select(g => g.RevisionId).Distinct().Count() != PendingGuitars.Count
      || PendingBrands.Any(g => g.RevisionId <= 0) || PendingBrands.Select(g => g.RevisionId).Distinct().Count() != PendingBrands.Count
      || PendingLuthiers.Any(g => g.RevisionId <= 0) || PendingLuthiers.Select(g => g.RevisionId).Distinct().Count() != PendingLuthiers.Count)
      yield return new ValidationResult("Pending revision IDs must be positive and unique.");
    if (Guitars.Any(g => g.GuitarId <= 0) || Guitars.Select(g => g.GuitarId).Distinct().Count() != Guitars.Count)
      yield return new ValidationResult("Guitar IDs must be positive and unique.", [nameof(Guitars)]);
    if (Guitars.Count(g => g.IsPrimary) + PendingGuitars.Count(g => g.IsPrimary) > 1)
      yield return new ValidationResult("Only one guitar can be primary.", [nameof(Guitars)]);
    if (Brands.Any(g => g.BrandId <= 0) || Brands.Select(g => g.BrandId).Distinct().Count() != Brands.Count)
      yield return new ValidationResult("Brand IDs must be positive and unique.", [nameof(Brands)]);
    if (Luthiers.Any(g => g.LuthierId <= 0) || Luthiers.Select(g => g.LuthierId).Distinct().Count() != Luthiers.Count)
      yield return new ValidationResult("Luthier IDs must be positive and unique.", [nameof(Luthiers)]);
    if (Guitars.Cast<GuitaristRelationshipInput>().Concat(Brands).Concat(Luthiers)
      .Concat(PendingGuitars).Concat(PendingBrands).Concat(PendingLuthiers)
      .Any(g => g.StartDate > g.EndDate))
      yield return new ValidationResult("A relationship's end date must be on or after its start date.");
  }
}

public abstract class GuitaristRelationshipInput
{
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}

public class GuitaristGuitarInput : GuitaristRelationshipInput
{
  [Range(1, int.MaxValue)]
  public int GuitarId { get; set; }
  public bool IsPrimary { get; set; }
}

public class GuitaristPendingGuitarInput : GuitaristRelationshipInput
{
  [Range(1, int.MaxValue)]
  public int RevisionId { get; set; }
  public bool IsPrimary { get; set; }
}

public class GuitaristBrandInput : GuitaristRelationshipInput
{
  [Range(1, int.MaxValue)]
  public int BrandId { get; set; }
}

public class GuitaristLuthierInput : GuitaristRelationshipInput
{
  [Range(1, int.MaxValue)]
  public int LuthierId { get; set; }
}

public class GuitaristPendingAffiliationInput : GuitaristRelationshipInput
{
  [Range(1, int.MaxValue)]
  public int RevisionId { get; set; }
}
