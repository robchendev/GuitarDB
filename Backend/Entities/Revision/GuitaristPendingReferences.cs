namespace Backend.Entities.Revision;

public class GuitaristPendingGuitar
{
  public int RevisionId { get; set; }
  public GuitarRevision Revision { get; set; } = null!;
  public bool IsPrimary { get; set; }
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}

public class GuitaristPendingBrand
{
  public int RevisionId { get; set; }
  public BrandRevision Revision { get; set; } = null!;
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}

public class GuitaristPendingLuthier
{
  public int RevisionId { get; set; }
  public LuthierRevision Revision { get; set; } = null!;
  public DateOnly? StartDate { get; set; }
  public DateOnly? EndDate { get; set; }
}
