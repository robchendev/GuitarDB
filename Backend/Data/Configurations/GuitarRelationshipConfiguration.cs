using Backend.Entities.Abstract;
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
      links.HasKey(pickupOwnerKey, nameof(Entities.GuitarPickup.PickupId));
      links.HasOne(p => p.Pickup).WithMany().HasForeignKey(p => p.PickupId).OnDelete(DeleteBehavior.Restrict);
    });

    builder.HasOne(g => g.FingerboardMaterial)
      .WithMany()
      .HasForeignKey(g => g.FingerboardMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.FingerboardMaterialConstruction)
      .WithMany()
      .HasForeignKey(g => g.FingerboardMaterialConstructionId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.FingerboardMaterialGrade)
      .WithMany()
      .HasForeignKey(g => g.FingerboardMaterialGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.NeckMaterial)
      .WithMany()
      .HasForeignKey(g => g.NeckMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NeckMaterialConstruction)
      .WithMany()
      .HasForeignKey(g => g.NeckMaterialConstructionId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NeckMaterialGrade)
      .WithMany()
      .HasForeignKey(g => g.NeckMaterialGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.TopMaterial)
      .WithMany()
      .HasForeignKey(g => g.TopMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.TopMaterialConstruction)
      .WithMany()
      .HasForeignKey(g => g.TopMaterialConstructionId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.TopMaterialGrade)
      .WithMany()
      .HasForeignKey(g => g.TopMaterialGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.BackMaterial)
      .WithMany()
      .HasForeignKey(g => g.BackMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BackMaterialConstruction)
      .WithMany()
      .HasForeignKey(g => g.BackMaterialConstructionId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BackMaterialGrade)
      .WithMany()
      .HasForeignKey(g => g.BackMaterialGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.SidesMaterial)
      .WithMany()
      .HasForeignKey(g => g.SidesMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.SidesMaterialConstruction)
      .WithMany()
      .HasForeignKey(g => g.SidesMaterialConstructionId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.SidesMaterialGrade)
      .WithMany()
      .HasForeignKey(g => g.SidesMaterialGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.BridgeMaterial)
      .WithMany()
      .HasForeignKey(g => g.BridgeMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BridgeMaterialConstruction)
      .WithMany()
      .HasForeignKey(g => g.BridgeMaterialConstructionId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BridgeMaterialGrade)
      .WithMany()
      .HasForeignKey(g => g.BridgeMaterialGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.BindingMaterial)
      .WithMany()
      .HasForeignKey(g => g.BindingMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.SaddleMaterial)
      .WithMany()
      .HasForeignKey(g => g.SaddleMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NutMaterial)
      .WithMany()
      .HasForeignKey(g => g.NutMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BridgePinMaterial)
      .WithMany()
      .HasForeignKey(g => g.BridgePinMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
  }
}
