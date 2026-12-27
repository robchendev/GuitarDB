using System.ComponentModel.DataAnnotations;
using Backend.Common;

namespace Backend.DTOs;

public class MaterialInput
{
  public const int MaximumNameLength = 100;
  public const int MaximumDescriptionLength = 2000;

  [Required]
  [MaxLength(MaximumNameLength)]
  [SingleLineText]
  public required string Name { get; set; }

  [MaxLength(MaximumDescriptionLength)]
  public string? Description { get; set; }
}
