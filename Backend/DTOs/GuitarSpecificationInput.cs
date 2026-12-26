using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class GuitarSpecificationInput
{
  public const int MaximumNameLength = 100;

  [Required]
  [MaxLength(MaximumNameLength)]
  public required string Name { get; set; }
}
