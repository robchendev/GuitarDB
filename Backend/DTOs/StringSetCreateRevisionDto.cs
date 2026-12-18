using System.ComponentModel.DataAnnotations;
using Backend.DTOs.Abstract;

namespace Backend.DTOs;

public class StringSetCreateRevisionDto : BaseRevisionDto
{
  [Range(1, int.MaxValue)]
  public int? BrandId { get; set; }

  [Required(AllowEmptyStrings = true), MaxLength(100)]
  public required string Name { get; set; }

  [MaxLength(100)]
  public string? WrapMaterial { get; set; }

  [MaxLength(50)]
  public string? Gauge { get; set; }

  [MaxLength(2000)]
  public string? Description { get; set; }
}
