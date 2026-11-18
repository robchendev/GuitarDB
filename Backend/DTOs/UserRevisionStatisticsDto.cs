namespace Backend.DTOs;

public class UserRevisionStatisticsDto
{
  public DateTime CreatedAt { get; set; }
  public int Pending { get; set; }
  public int Approved { get; set; }
  public int Rejected { get; set; }
  public int Submitted => Pending + Approved + Rejected;
}
