using Backend.Common.Interfaces;

namespace Backend.DTOs.Interfaces;

public interface IRevisionSnapshotDto : IHasId, IRevisionMetadataDto
{
  public string Comment { get; set; }
  public int? Version { get; set; }
  public int? ParentRevisionId { get; set; }
  public uint RowVersion { get; set; }

  public DateTime? CreatedAt { get; set; }
  public DateTime? UpdatedAt { get; set; }

  public string? CreatedBy { get; set; }
}
