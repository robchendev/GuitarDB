using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class UserVerificationInput
{
  [Required, RegularExpression("^(Guitar|Brand|Luthier|Guitarist)$")]
  public required string EntityType { get; set; }
  [Range(1, int.MaxValue)]
  public int EntityId { get; set; }
  public bool Extended { get; set; }
  public bool LinkedAccount { get; set; }
}

public class UserVerificationDto
{
  public string EntityType { get; set; } = null!;
  public int EntityId { get; set; }
  public string Name { get; set; } = null!;
  public bool Extended { get; set; }
  public bool LinkedAccount { get; set; }
  public bool OrdinaryGrant { get; set; } = true;
  public DateTime GrantedAt { get; set; }
}
