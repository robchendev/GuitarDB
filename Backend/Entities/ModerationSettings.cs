namespace Backend.Entities;

public class ModerationSettings
{
  public int Id { get; set; } = 1;
  public bool EditingPaused { get; set; }
  public bool ReviewsPaused { get; set; }
  public uint RowVersion { get; set; }
}
