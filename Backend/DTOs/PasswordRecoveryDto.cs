using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public sealed class ForgotPasswordDto
{
  [Required]
  [EmailAddress]
  [MaxLength(254)]
  public required string Email { get; set; }
}

public sealed class ResetPasswordDto
{
  [Range(1, int.MaxValue)]
  public int UserId { get; set; }

  [Required]
  [MaxLength(4096)]
  public required string Token { get; set; }

  [Required]
  [StringLength(64, MinimumLength = 8)]
  public required string NewPassword { get; set; }

  [Required]
  [StringLength(64, MinimumLength = 8)]
  public required string ConfirmNewPassword { get; set; }
}
