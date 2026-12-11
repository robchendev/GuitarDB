using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class VerificationRequestInput
{
  [Required, RegularExpression("^(Guitar|Brand|Luthier|Guitarist)$")]
  public required string EntityType { get; set; }
  [Range(1, int.MaxValue)]
  public int EntityId { get; set; }
  [Required, StringLength(4000, MinimumLength = 1)]
  public required string Proof { get; set; }
}

public class VerificationRequestDto
{
  public int Id { get; set; }
  public int UserId { get; set; }
  public string? Username { get; set; }
  public string EntityType { get; set; } = null!;
  public int EntityId { get; set; }
  public string EntityName { get; set; } = null!;
  public string Proof { get; set; } = null!;
  public DateTime CreatedAt { get; set; }
}

public class ReviewVerificationInput
{
  public bool Approve { get; set; }
}

public class VerificationVisibilityDto
{
  public bool Guitar { get; set; }
  public bool Brand { get; set; }
  public bool Luthier { get; set; }
  public bool Guitarist { get; set; }
}
