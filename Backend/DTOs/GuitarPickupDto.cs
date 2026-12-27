using Backend.Enums;

namespace Backend.DTOs;

public sealed record GuitarPickupDto
{
  public int Ordinal { get; init; }
  public PickupExcerptDto? Pickup { get; init; }
  public string? PickupText { get; init; }
  public PickupPosition? Position { get; init; }
}
