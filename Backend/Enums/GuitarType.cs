namespace Backend.Enums;

public enum GuitarType
{
  Acoustic = 1,
  Classical = 2,
  SolidBodyElectric = 3,
  HollowOrSemiHollowElectric = 4
}

public enum GuitarBodyConstruction
{
  Hollow = 1,
  SemiHollow = 2
}

public enum GuitarNeckJoint
{
  BoltOn = 1,
  SetNeck = 2,
  NeckThrough = 3,
  Dovetail = 4,
  MortiseAndTenon = 5
}

public enum FingerboardRadiusType
{
  Flat = 1,
  Constant = 2,
  Compound = 3
}

public enum PickupPosition
{
  Neck = 1,
  Middle = 2,
  Bridge = 3,
  UnderSaddle = 4,
  Soundhole = 5,
  Contact = 6,
  Internal = 7,
  External = 8
}
