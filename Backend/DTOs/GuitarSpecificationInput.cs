using System.ComponentModel.DataAnnotations;
using Backend.Common;

namespace Backend.DTOs;

public class GuitarSpecificationInput
{
  public const int MaximumNameLength = 100;

  [Required]
  [MaxLength(MaximumNameLength)]
  [SingleLineText]
  public required string Name { get; set; }
}
