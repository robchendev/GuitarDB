using Backend.Enums;

namespace Backend.Entities;

public class GuitarPickup
{
  public int Ordinal { get; set; }
  public int? PickupId { get; set; }
  public Pickup? Pickup { get; set; }
  public string? PickupText { get; set; }
  public PickupPosition? Position { get; set; }
}
