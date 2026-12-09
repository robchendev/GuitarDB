using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class GuitaristPlatformDto
{
  [Required, MaxLength(100)]
  public string Platform { get; set; } = string.Empty;

  [Required, MaxLength(2048)]
  public string Url { get; set; } = string.Empty;
}
