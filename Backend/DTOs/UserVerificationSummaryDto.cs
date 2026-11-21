namespace Backend.DTOs;

public class UserVerificationSummaryDto
{
  public int Id { get; set; }
  public string? Username { get; set; }
  public int DirectVerifications { get; set; }
  public int ExtendedVerifications { get; set; }
}
