using Backend.Common.Interfaces;

namespace Backend.DTOs;

public class TunerMachineHeadExcerptDto : IHasId
{
  public required int Id { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public required string Name { get; set; }
}

public class TunerMachineHeadDto : TunerMachineHeadExcerptDto
{
  public int? BaseRevisionId { get; set; }
  public string? Description { get; set; }
}
