using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class EditRolesInput
{
  [Range(1, int.MaxValue)]
  public int UserId { get; set; }

  [Required, MaxLength(256)]
  public required string ConcurrencyStamp { get; set; }

  [Required]
  public required string[] Roles { get; set; }
}
