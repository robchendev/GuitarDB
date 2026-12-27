using Backend.Enums;
using Backend.Interfaces.Entities;

namespace Backend.Entities.Revision;

public sealed class SolidBodyElectricGuitarRevision : GuitarRevision, IElectricGuitarSpecifications, ISolidBodyGuitarSpecifications
{
  public SolidBodyElectricGuitarRevision(int id) : base(id) => GuitarType = GuitarType.SolidBodyElectric;
  public int? BodyMaterialId { get; set; }
  public bool? HasVibrato { get; set; }
  public bool? BridgeStringLocking { get; set; }
  public bool? NutStringLocking { get; set; }
}
