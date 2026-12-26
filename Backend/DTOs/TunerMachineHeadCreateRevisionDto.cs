using System.ComponentModel.DataAnnotations;
using Backend.DTOs.Abstract;

namespace Backend.DTOs;

public class TunerMachineHeadCreateRevisionDto : BaseRevisionDto
{
  [Required(AllowEmptyStrings = true), MaxLength(100)]
  public required string Name { get; set; }

  [Range(1, int.MaxValue)]
  public int? BrandId { get; set; }

  [MaxLength(2000)]
  public string? Description { get; set; }
}
