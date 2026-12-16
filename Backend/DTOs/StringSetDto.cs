using Backend.Common.Interfaces;

namespace Backend.DTOs;

public class StringSetExcerptDto : IHasId
{
  public required int Id { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public required string Name { get; set; }
  public required string WrapMaterial { get; set; }
  public required string Gauge { get; set; }
}

public class StringSetDto : StringSetExcerptDto
{
  public int? BaseRevisionId { get; set; }
  public string? Description { get; set; }
}
