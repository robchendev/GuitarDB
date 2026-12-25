using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using Backend.Interfaces.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public sealed class TypedGuitarRevisionConfiguration : IEntityTypeConfiguration<AcousticGuitarRevision>,
  IEntityTypeConfiguration<ClassicalGuitarRevision>, IEntityTypeConfiguration<SolidBodyElectricGuitarRevision>,
  IEntityTypeConfiguration<HollowOrSemiHollowElectricGuitarRevision>
{
  public void Configure(EntityTypeBuilder<AcousticGuitarRevision> builder)
  {
    Resonant(builder);
    Acoustic(builder);
  }

  public void Configure(EntityTypeBuilder<ClassicalGuitarRevision> builder)
  {
    Resonant(builder);
    Acoustic(builder);
  }

  public void Configure(EntityTypeBuilder<SolidBodyElectricGuitarRevision> builder)
  {
    Electric(builder);
    builder.Property(r => r.BodyMaterialId).HasColumnName("body_material_id");
    builder.HasOne<Material>().WithMany().HasForeignKey(r => r.BodyMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
  }

  public void Configure(EntityTypeBuilder<HollowOrSemiHollowElectricGuitarRevision> builder)
  {
    Resonant(builder);
    Electric(builder);
    builder.Property(r => r.BodyConstruction).HasColumnName("body_construction");
  }

  private static void Resonant<T>(EntityTypeBuilder<T> builder) where T : GuitarRevision, IResonantGuitarSpecifications
  {
    builder.Property(r => r.GuitarBracingTypeId).HasColumnName("guitar_bracing_type_id");
    builder.HasOne<GuitarBracingType>().WithMany().HasForeignKey(r => r.GuitarBracingTypeId).OnDelete(DeleteBehavior.ClientSetNull);
    Material(builder, "Top", "top", true);
    Material(builder, "Back", "back", true);
    Material(builder, "Sides", "sides", true);
  }

  private static void Acoustic<T>(EntityTypeBuilder<T> builder) where T : GuitarRevision, IAcousticGuitarMaterials
  {
    Material(builder, "BridgePin", "bridge_pin", false);
  }

  private static void Material<T>(EntityTypeBuilder<T> builder, string part, string column, bool constructionGrade)
    where T : GuitarRevision
  {
    builder.Property<int?>($"{part}MaterialId").HasColumnName($"{column}_material_id");
    builder.HasOne<Material>().WithMany().HasForeignKey($"{part}MaterialId").OnDelete(DeleteBehavior.ClientSetNull);
    if (constructionGrade)
    {
      builder.Property<int?>($"{part}MaterialConstructionGradeId").HasColumnName($"{column}_material_construction_grade_id");
      builder.HasOne<MaterialConstructionGrade>().WithMany().HasForeignKey($"{part}MaterialConstructionGradeId")
        .OnDelete(DeleteBehavior.ClientSetNull);
    }
  }

  private static void Electric<T>(EntityTypeBuilder<T> builder) where T : GuitarRevision, IElectricGuitarSpecifications
  {
    builder.Property(r => r.HasVibrato).HasColumnName("has_vibrato");
    builder.Property(r => r.BridgeStringLocking).HasColumnName("bridge_string_locking");
    builder.Property(r => r.NutStringLocking).HasColumnName("nut_string_locking");
  }
}
