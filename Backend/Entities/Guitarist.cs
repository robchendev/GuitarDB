using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;

namespace Backend.Entities;

public class Guitarist : BaseGuitaristEntity, IHasId
{
  public int Id { get; set; }
  public ICollection<GuitaristRevision> Revisions { get; set; } = [];
}
