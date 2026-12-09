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
  public List<int> BrandIds { get; set; } = [];

  [Required]
  public List<int> LuthierIds { get; set; } = [];

  [Required]
  public List<GuitaristPendingGuitarInput> PendingGuitars { get; set; } = [];
  [Required]
  public List<int> BrandRevisionIds { get; set; } = [];
  [Required]
  public List<int> LuthierRevisionIds { get; set; } = [];

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Guitars == null || BrandIds == null || LuthierIds == null
      || PendingGuitars == null || BrandRevisionIds == null || LuthierRevisionIds == null)
      yield break;
    if (PendingGuitars.Any(g => g is null))
    {
      yield return new ValidationResult("Pending guitar links cannot be null.", [nameof(PendingGuitars)]);
      yield break;
    }
    if (PendingGuitars.Any(g => g.RevisionId <= 0)
      || PendingGuitars.Select(g => g.RevisionId).Distinct().Count() != PendingGuitars.Count
      || BrandRevisionIds.Any(id => id <= 0) || BrandRevisionIds.Distinct().Count() != BrandRevisionIds.Count
      || LuthierRevisionIds.Any(id => id <= 0) || LuthierRevisionIds.Distinct().Count() != LuthierRevisionIds.Count)
      yield return new ValidationResult("Pending revision IDs must be positive and unique.");
    if (Guitars.Any(g => g is null))
    {
      yield return new ValidationResult("Guitar links cannot be null.", [nameof(Guitars)]);
      yield break;
    }
    if (Guitars.Select(g => g.GuitarId).Distinct().Count() != Guitars.Count)
      yield return new ValidationResult("A guitar can only be linked once.", [nameof(Guitars)]);
    if (Guitars.Count(g => g.IsPrimary) + PendingGuitars.Count(g => g.IsPrimary) > 1)
      yield return new ValidationResult("Only one guitar can be primary.", [nameof(Guitars)]);
    if (BrandIds.Any(id => id <= 0) || BrandIds.Distinct().Count() != BrandIds.Count)
      yield return new ValidationResult("Brand IDs must be positive and unique.", [nameof(BrandIds)]);
    if (LuthierIds.Any(id => id <= 0) || LuthierIds.Distinct().Count() != LuthierIds.Count)
      yield return new ValidationResult("Luthier IDs must be positive and unique.", [nameof(LuthierIds)]);
  }
}

public class GuitaristGuitarInput
{
  [Range(1, int.MaxValue)]
  public int GuitarId { get; set; }
  public bool IsPrimary { get; set; }
}

public class GuitaristPendingGuitarInput
{
  [Range(1, int.MaxValue)]
  public int RevisionId { get; set; }
  public bool IsPrimary { get; set; }
}
