using Backend.DTOs.Interfaces;

namespace Backend.DTOs;

public class Change
{
  public object? Old { get; set; }
  public object? New { get; set; }
}

public class RevisionDiffDto
{
  public int EntityId { get; set; }
  public Dictionary<string, Change> Changes { get; set; } = new();
  public uint RowVersion { get; set; }

  public static RevisionDiffDto FromSnapshots(int entityId, IRevisionSnapshotDto oldRevision, IRevisionSnapshotDto newRevision)
  {
    var diff = new RevisionDiffDto { EntityId = entityId, RowVersion = newRevision.RowVersion };
    diff.Changes["id"] = new Change { Old = oldRevision.Id, New = newRevision.Id };
    diff.Changes["createdAt"] = new Change { Old = oldRevision.CreatedAt, New = newRevision.CreatedAt };
    diff.Changes["createdBy"] = new Change { Old = oldRevision.CreatedBy, New = newRevision.CreatedBy };
    diff.Changes["version"] = new Change { Old = oldRevision.Version, New = newRevision.Version };
    diff.Changes["comment"] = new Change { Old = oldRevision.Comment, New = newRevision.Comment };
    return diff;
  }
}
