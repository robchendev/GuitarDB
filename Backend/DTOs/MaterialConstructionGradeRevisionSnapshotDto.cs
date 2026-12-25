using Backend.DTOs.Interfaces;

namespace Backend.DTOs;

public class MaterialConstructionGradeRevisionSnapshotDto : IRevisionSnapshotDto
{
  public required int Id { get; set; }
  public int? MaterialConstructionGradeId { get; set; }
  public string Name { get; set; } = string.Empty;
  public string? Description { get; set; }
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
  public bool IsModerated { get; set; }
}
