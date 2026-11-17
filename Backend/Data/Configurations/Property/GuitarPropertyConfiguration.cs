using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Property;

public static class GuitarPropertyConfiguration
{
  public static void ApplyCommonProperties<T>(EntityTypeBuilder<T> builder) where T : class
  {
    builder.Property("Name").HasMaxLength(100);
    builder.Property("Description").HasMaxLength(2000);
    builder.Property("ScaleLength").HasPrecision(7, 3);
    builder.ToTable(table =>
    {
      table.HasCheckConstraint("ck_number_of_strings", "number_of_strings IS NULL OR number_of_strings > 0");
      table.HasCheckConstraint("ck_number_of_frets", "number_of_frets IS NULL OR number_of_frets >= 0");
      table.HasCheckConstraint("ck_scale_length", "scale_length IS NULL OR scale_length > 0");
      table.HasCheckConstraint("ck_weight_grams", "weight_grams IS NULL OR weight_grams > 0");
      foreach (var part in new[] { "fingerboard", "neck", "top", "back", "sides", "bridge" })
      {
        table.HasCheckConstraint($"ck_{part}_material",
          $"{part}_material_id IS NOT NULL OR ({part}_material_construction_id IS NULL AND {part}_material_grade_id IS NULL)");
      }
    });
  }
}
