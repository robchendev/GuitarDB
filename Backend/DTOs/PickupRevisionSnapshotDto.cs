using Backend.DTOs.Interfaces;
using Backend.Enums;

namespace Backend.DTOs;

public class PickupRevisionSnapshotDto : IRevisionSnapshotDto
{
  public required int Id { get; set; }
  public int? PickupId { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public required string Name { get; set; }
  public PickupSensingTechnology[]? SensingTechnologies { get; set; }
  public MagneticCoilConstruction? MagneticCoilConstruction { get; set; }
  public PickupPowerRequirement? PowerRequirement { get; set; }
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
