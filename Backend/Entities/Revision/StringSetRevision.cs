using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class StringSetRevision : BaseStringSetEntity, IRevisionEntity
{
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? StringSetId { get; set; }
  public StringSet? StringSet { get; set; }

  public StringSetRevision(int id)
  {
    if (id <= 0) throw new ArgumentOutOfRangeException(nameof(id));
    Id = id;
  }
}
