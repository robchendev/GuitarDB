using System.ComponentModel.DataAnnotations.Schema;
using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class TutorialRevision : BaseTutorialEntity, IRevisionEntity
{
  [DatabaseGenerated(DatabaseGeneratedOption.None)]
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? TutorialId { get; set; }
  public Tutorial? Tutorial { get; set; }
  public ICollection<TutorialNotationReference> NotationReferences { get; set; } = [];

  public TutorialRevision(int id)
  {
    ArgumentOutOfRangeException.ThrowIfNegativeOrZero(id);
    Id = id;
  }
}
