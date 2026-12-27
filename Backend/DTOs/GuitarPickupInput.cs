using System.Text.Json.Serialization;
using Backend.Enums;

namespace Backend.DTOs;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public sealed record GuitarPickupInput
{
  public int? PickupId { get; init; }
  public string? PickupText { get; init; }
  public PickupPosition? Position { get; init; }
}
