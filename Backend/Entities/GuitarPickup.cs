namespace Backend.Entities;

public class GuitarPickup
{
  public int PickupId { get; set; }
  public Pickup Pickup { get; set; } = null!;
}
