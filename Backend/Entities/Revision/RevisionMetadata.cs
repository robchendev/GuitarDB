using System.ComponentModel.DataAnnotations;
using Backend.Entities.Abstract;
using Backend.Enums;

namespace Backend.Entities.Revision;

public class RevisionMetadata : BaseAuditableEntity
{
  // Shares its Id with exactly one typed revision.
  public RevisionStatus Status { get; set; }
  public int? ParentRevisionId { get; set; }
  public int? Version { get; set; }
  public string Comment { get; set; } = string.Empty;

  // concurrency tracking
  public uint RowVersion { get; set; }

  public RevisionMetadata ParentRevision { get; set; } = null!;

  // Navigation to exactly one of the revision types
  public GuitarRevision? GuitarRevision { get; set; } = null!;
  public LuthierRevision? LuthierRevision { get; set; } = null!;
  public BrandRevision? BrandRevision { get; set; } = null!;
  public GuitaristRevision? GuitaristRevision { get; set; }
  public TutorialRevision? TutorialRevision { get; set; }
  public PickupRevision? PickupRevision { get; set; }
  public StringSetRevision? StringSetRevision { get; set; }
  public TunerMachineHeadRevision? TunerMachineHeadRevision { get; set; }
  public MaterialRevision? MaterialRevision { get; set; }
  public MaterialConstructionGradeRevision? MaterialConstructionGradeRevision { get; set; }
}
