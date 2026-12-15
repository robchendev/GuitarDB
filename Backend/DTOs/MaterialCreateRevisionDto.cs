using System.ComponentModel.DataAnnotations;
using Backend.DTOs.Abstract;

namespace Backend.DTOs;

public class MaterialCreateRevisionDto : BaseRevisionDto
{
  [Required(AllowEmptyStrings = true)]
  [MaxLength(100)]
  public required string Name { get; set; }

  [MaxLength(2000)]
  public string? Description { get; set; }
}
