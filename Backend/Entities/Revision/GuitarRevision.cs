using System.ComponentModel.DataAnnotations.Schema;
using Backend.Entities.Abstract;
using Backend.Enums;

namespace Backend.Entities.Revision;

public abstract class GuitarRevision : BaseGuitarEntity, IRevisionEntity
{
  [DatabaseGenerated(DatabaseGeneratedOption.None)]
  public int Id { get; private set; }
  public RevisionMetadata RevisionMetadata { get; set; } = null!;
  public int? GuitarId { get; set; }
  public Guitar? Guitar { get; set; }
  public override GuitarType GuitarType { get; set; }

  protected GuitarRevision(int id)
  {
    if (id <= 0) throw new ArgumentException("Id must be a positive integer.", nameof(id));
    Id = id;
  }
}
