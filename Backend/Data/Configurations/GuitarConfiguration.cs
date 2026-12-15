using Backend.Data.Configurations.Property;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class GuitarConfiguration : IEntityTypeConfiguration<Guitar>
{
  public void Configure(EntityTypeBuilder<Guitar> builder)
  {
    GuitarPropertyConfiguration.ApplyCommonProperties(builder);
    GuitarRelationshipConfiguration.ApplyCommonRelationships(builder, "guitars_pickups", "GuitarId");
    builder.ToTable(table =>
    {
      foreach (var part in new[] { "fingerboard", "neck", "top", "back", "sides", "bridge" })
      {
        table.HasCheckConstraint($"ck_{part}_material",
          $"{part}_material_id IS NOT NULL OR {part}_material_construction_grade_id IS NULL");
      }
    });
    builder.HasOne(g => g.StringSet).WithMany(s => s.Guitars)
      .HasForeignKey(g => g.StringSetId).OnDelete(DeleteBehavior.ClientSetNull);

    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex("NormalizedName", nameof(Guitar.BrandId))
      .IsUnique()
      .HasFilter("brand_id IS NOT NULL");
    builder.HasIndex("NormalizedName", nameof(Guitar.LuthierId))
      .IsUnique()
      .AreNullsDistinct(false)
      .HasFilter("brand_id IS NULL");

    // Guitars > Luthier
    builder
      .HasOne(g => g.Luthier)
      .WithMany(l => l.Guitars)
      .HasForeignKey(g => g.LuthierId)
      .OnDelete(DeleteBehavior.Restrict);

    builder.HasOne(g => g.Brand)
      .WithMany(b => b.Guitars)
      .HasForeignKey(g => g.BrandId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.Country)
      .WithMany(c => c.Guitars)
      .HasForeignKey(g => g.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.GuitarType)
      .WithMany(t => t.Guitars)
      .HasForeignKey(g => g.GuitarTypeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.GuitarBodyShape)
      .WithMany(s => s.Guitars)
      .HasForeignKey(g => g.GuitarBodyShapeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.GuitarBracingType)
      .WithMany(t => t.Guitars)
      .HasForeignKey(g => g.GuitarBracingTypeId)
      .OnDelete(DeleteBehavior.ClientSetNull);
  }
}
