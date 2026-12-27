using Backend.Data.Configurations.Property;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class GuitarConfiguration : IEntityTypeConfiguration<Guitar>
{
  public void Configure(EntityTypeBuilder<Guitar> builder)
  {
    GuitarPropertyConfiguration.ApplyCommonProperties(builder);
    GuitarRelationshipConfiguration.ApplyCommonRelationships(builder, "guitars_pickups", "GuitarId");
    var voteCount = builder.Property(guitar => guitar.SoundProfileVoteCount).HasDefaultValue(0).ValueGeneratedOnAddOrUpdate();
    voteCount.Metadata.SetBeforeSaveBehavior(PropertySaveBehavior.Ignore);
    voteCount.Metadata.SetAfterSaveBehavior(PropertySaveBehavior.Ignore);
    foreach (var trait in new[] { "Tone", "Sustain", "Attack", "NoteSeparation", "Overtones", "Fullness", "DynamicRange", "AcousticVolume" })
    {
      var count = builder.Property<int>($"SoundProfile{trait}Count").HasDefaultValue(0).ValueGeneratedOnAddOrUpdate();
      count.Metadata.SetBeforeSaveBehavior(PropertySaveBehavior.Ignore);
      count.Metadata.SetAfterSaveBehavior(PropertySaveBehavior.Ignore);
      foreach (var statistic in new[] { "Average", "Median" })
      {
        var property = builder.Property<double?>($"SoundProfile{trait}{statistic}").ValueGeneratedOnAddOrUpdate();
        property.Metadata.SetBeforeSaveBehavior(PropertySaveBehavior.Ignore);
        property.Metadata.SetAfterSaveBehavior(PropertySaveBehavior.Ignore);
      }
    }
    foreach (var part in new[] { "Top", "Back", "Sides" })
    {
      builder.HasOne<Material>($"{part}Material").WithMany()
        .HasForeignKey($"{part}MaterialId").OnDelete(DeleteBehavior.ClientSetNull);
      builder.HasOne<MaterialConstructionGrade>($"{part}MaterialConstructionGrade").WithMany()
        .HasForeignKey($"{part}MaterialConstructionGradeId").OnDelete(DeleteBehavior.ClientSetNull);
    }
    foreach (var part in new[] { "BridgePin", "Body" })
      builder.HasOne<Material>($"{part}Material").WithMany()
        .HasForeignKey($"{part}MaterialId").OnDelete(DeleteBehavior.ClientSetNull);
    builder.ToTable(table =>
    {
      foreach (var part in new[] { "fingerboard", "neck", "top", "back", "sides", "bridge" })
      {
        table.HasCheckConstraint($"ck_{part}_material",
          $"{part}_material_id IS NOT NULL OR {part}_material_construction_grade_id IS NULL");
      }
      table.HasCheckConstraint("ck_required_hollow_construction", $"guitar_type <> {(int)GuitarType.HollowOrSemiHollowElectric} OR body_construction IS NOT NULL");
    });
    builder.HasOne(g => g.StringSet).WithMany(s => s.Guitars)
      .HasForeignKey(g => g.StringSetId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.TunerMachineHead).WithMany(t => t.Guitars)
      .HasForeignKey(g => g.TunerMachineHeadId).OnDelete(DeleteBehavior.ClientSetNull);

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
