using Backend.Entities.Abstract;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public static class GuitarRelationshipConfiguration
{
  public static void ApplyCommonRelationships<T>(EntityTypeBuilder<T> builder, string pickupTable, string pickupOwnerKey)
    where T : BaseGuitarEntity
  {
    builder.OwnsMany(g => g.Pickups, links =>
    {
      links.ToTable(pickupTable);
      links.WithOwner().HasForeignKey(pickupOwnerKey);
      links.HasKey(pickupOwnerKey, nameof(Entities.GuitarPickup.Ordinal));
      links.Property(p => p.Ordinal).ValueGeneratedNever();
      links.Property(p => p.PickupText).HasMaxLength(100);
      links.ToTable(table =>
      {
        table.HasCheckConstraint("ck_pickup_ordinal", "ordinal >= 0");
        table.HasCheckConstraint("ck_pickup_identity",
          "(pickup_id IS NOT NULL AND pickup_text IS NULL) OR (pickup_id IS NULL AND pickup_text IS NOT NULL AND length(btrim(pickup_text)) > 0)");
        table.HasCheckConstraint("ck_pickup_position", $"position IS NULL OR position BETWEEN {(int)PickupPosition.Neck} AND {(int)PickupPosition.External}");
      });
      links.HasOne(p => p.Pickup).WithMany().HasForeignKey(p => p.PickupId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.HasOne(g => g.FingerboardMaterial).WithMany()
      .HasForeignKey(g => g.FingerboardMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.FingerboardMaterialConstructionGrade).WithMany()
      .HasForeignKey(g => g.FingerboardMaterialConstructionGradeId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NeckMaterial).WithMany()
      .HasForeignKey(g => g.NeckMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NeckMaterialConstructionGrade).WithMany()
      .HasForeignKey(g => g.NeckMaterialConstructionGradeId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BindingMaterial).WithMany()
      .HasForeignKey(g => g.BindingMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NutMaterial).WithMany()
      .HasForeignKey(g => g.NutMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BridgeMaterial).WithMany()
      .HasForeignKey(g => g.BridgeMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BridgeMaterialConstructionGrade).WithMany()
      .HasForeignKey(g => g.BridgeMaterialConstructionGradeId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.SaddleMaterial).WithMany()
      .HasForeignKey(g => g.SaddleMaterialId).OnDelete(DeleteBehavior.ClientSetNull);
  }
}
