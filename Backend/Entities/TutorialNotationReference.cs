using Backend.Entities.Revision;

namespace Backend.Entities;

public class TutorialNotationReference
{
  public int TutorialRevisionId { get; set; }
  public TutorialRevision TutorialRevision { get; set; } = null!;
  public Guid NotationScoreId { get; set; }
  public NotationScore NotationScore { get; set; } = null!;
}
