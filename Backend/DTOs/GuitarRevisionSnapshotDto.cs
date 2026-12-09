using Backend.DTOs.Abstract;
using Backend.DTOs.Interfaces;

namespace Backend.DTOs;

public class GuitarRevisionSnapshotDto : BaseGuitarDto, IRevisionSnapshotDto
{
  public required int Id { get; set; }
  public int? GuitarId { get; set; }
  public bool CanApproveOwnRevision { get; set; }

  [System.Text.Json.Serialization.JsonIgnore]
  public RevisionDependencyDto? PendingBrand { get; set; }
  [System.Text.Json.Serialization.JsonIgnore]
  public RevisionDependencyDto? PendingLuthier { get; set; }
  public IEnumerable<RevisionDependencyDto> Dependencies => new[] { PendingBrand, PendingLuthier }.OfType<RevisionDependencyDto>();

  public string Comment { get; set; } = null!;
  public string Status { get; set; } = null!;
  public int? Version { get; set; }
  public int? ParentRevisionId { get; set; }
  public uint RowVersion { get; set; }
  public DateTime? CreatedAt { get; set; }
  public DateTime? UpdatedAt { get; set; }
  public string? CreatedBy { get; set; }
  public int? CreatedById { get; set; }
  public string? UpdatedBy { get; set; }
  public int? UpdatedById { get; set; }
}
