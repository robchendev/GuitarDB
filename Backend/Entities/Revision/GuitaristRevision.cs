using System.ComponentModel.DataAnnotations.Schema;
using Backend.Entities.Abstract;

namespace Backend.Entities.Revision;

public class GuitaristRevision : BaseGuitaristEntity, IRevisionEntity
{
  [DatabaseGenerated(DatabaseGeneratedOption.None)]
  public int Id { get; private set; } // Created to be the same as RevisionMetadata Id, so this cannot be autoincremented
  public RevisionMetadata RevisionMetadata { get; set; } = null!; // uses Id as FK

  public int? GuitaristId { get; set; }
  public Guitarist? Guitarist { get; set; } = null!;

  public ICollection<GuitaristPendingGuitar> PendingGuitars { get; set; } = [];
  public ICollection<GuitaristPendingBrand> PendingBrands { get; set; } = [];
  public ICollection<GuitaristPendingLuthier> PendingLuthiers { get; set; } = [];

  public GuitaristRevision(int id)
  {
    if (id <= 0) throw new ArgumentException("Id must be a positive integer.", nameof(id));
    Id = id;
  }
}
