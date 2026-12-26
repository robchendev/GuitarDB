using Backend.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Property;

public static class GuitarPropertyConfiguration
{
  private const int MillimetrePrecision = 7;
  private const int MillimetreScale = 3;
  private const int GearRatioPrecision = 5;
  private const int GearRatioScale = 2;

  public static void ApplyCommonProperties<T>(EntityTypeBuilder<T> builder) where T : class
  {
    builder.Property("Name").HasMaxLength(100);
    builder.Property("Description").HasMaxLength(2000);
    builder.Property("ScaleLength").HasPrecision(MillimetrePrecision, MillimetreScale);
    builder.Property("NutWidthMm").HasPrecision(MillimetrePrecision, MillimetreScale);
    builder.Property("FingerboardRadiusMm").HasPrecision(MillimetrePrecision, MillimetreScale);
    builder.Property("FingerboardEndRadiusMm").HasPrecision(MillimetrePrecision, MillimetreScale);
    builder.Property("TunerGearRatio").HasPrecision(GearRatioPrecision, GearRatioScale);
    builder.ToTable(table =>
    {
      table.HasCheckConstraint("ck_number_of_strings", "number_of_strings IS NULL OR number_of_strings > 0");
      table.HasCheckConstraint("ck_number_of_frets", "number_of_frets IS NULL OR number_of_frets >= 0");
      table.HasCheckConstraint("ck_scale_length", "scale_length IS NULL OR scale_length > 0");
      table.HasCheckConstraint("ck_weight_grams", "weight_grams IS NULL OR weight_grams > 0");
      table.HasCheckConstraint("ck_guitar_type", $"guitar_type BETWEEN {(int)GuitarType.Acoustic} AND {(int)GuitarType.HollowOrSemiHollowElectric}");
      table.HasCheckConstraint("ck_nut_width", "nut_width_mm IS NULL OR nut_width_mm > 0");
      table.HasCheckConstraint("ck_neck_joint", $"neck_joint IS NULL OR neck_joint BETWEEN {(int)GuitarNeckJoint.BoltOn} AND {(int)GuitarNeckJoint.MortiseAndTenon}");
      table.HasCheckConstraint("ck_fingerboard_radius_type", $"fingerboard_radius_type IS NULL OR fingerboard_radius_type BETWEEN {(int)FingerboardRadiusType.Flat} AND {(int)FingerboardRadiusType.Compound}");
      table.HasCheckConstraint("ck_fingerboard_radius", "fingerboard_radius_mm IS NULL OR fingerboard_radius_mm > 0");
      table.HasCheckConstraint("ck_fingerboard_end_radius", "fingerboard_end_radius_mm IS NULL OR fingerboard_end_radius_mm > 0");
      table.HasCheckConstraint("ck_tuner_gear_ratio", "tuner_gear_ratio IS NULL OR tuner_gear_ratio > 0");
      table.HasCheckConstraint("ck_body_construction", $"body_construction IS NULL OR body_construction IN ({(int)GuitarBodyConstruction.Hollow}, {(int)GuitarBodyConstruction.SemiHollow})");
      table.HasCheckConstraint("ck_resonant_specifications",
        $"guitar_type <> {(int)GuitarType.SolidBodyElectric} OR (guitar_bracing_type_id IS NULL AND top_material_id IS NULL AND top_material_construction_grade_id IS NULL AND back_material_id IS NULL AND back_material_construction_grade_id IS NULL AND sides_material_id IS NULL AND sides_material_construction_grade_id IS NULL)");
      table.HasCheckConstraint("ck_acoustic_specifications",
        $"guitar_type IN ({(int)GuitarType.Acoustic}, {(int)GuitarType.Classical}) OR bridge_pin_material_id IS NULL");
      table.HasCheckConstraint("ck_electric_specifications",
        $"guitar_type IN ({(int)GuitarType.SolidBodyElectric}, {(int)GuitarType.HollowOrSemiHollowElectric}) OR (has_vibrato IS NULL AND bridge_string_locking IS NULL AND nut_string_locking IS NULL)");
      table.HasCheckConstraint("ck_solid_body_material", $"guitar_type = {(int)GuitarType.SolidBodyElectric} OR body_material_id IS NULL");
      table.HasCheckConstraint("ck_hollow_construction", $"guitar_type = {(int)GuitarType.HollowOrSemiHollowElectric} OR body_construction IS NULL");
    });
  }
}
