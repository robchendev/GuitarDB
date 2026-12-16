using Backend.Common.Interfaces;

namespace Backend.DTOs;

public class PickupExcerptDto : IHasId
{
  public required int Id { get; set; }
  public BrandExcerptDto? Brand { get; set; }
  public required string Name { get; set; }
  public required string Type { get; set; }
}

public class PickupDto : PickupExcerptDto
{
  public int? BaseRevisionId { get; set; }
  public string? Description { get; set; }
}
