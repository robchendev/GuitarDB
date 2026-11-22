using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public sealed class RegistrationEmailDto
{
  [Required]
  [EmailAddress]
  [MaxLength(254)]
  public required string Email { get; set; }

  public bool Google { get; set; }

  [MaxLength(1024)]
  public string? RedirectUrl { get; set; }
}

public sealed class CompleteGoogleDto
{
  [StringLength(20, MinimumLength = 3)]
  [RegularExpression("^[A-Za-z0-9-]+$")]
  public string? Username { get; set; }

  [MaxLength(2048)]
  public string? Verification { get; set; }

  [Range(1, int.MaxValue)]
  public int? ExpectedUserId { get; set; }
}

public sealed record GoogleSignInDto(UserDto? User, string? VerificationEmail = null);
