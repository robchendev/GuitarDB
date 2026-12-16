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
    builder.HasOne(g => g.FingerboardMaterialConstructionGrade)
      .WithMany()
      .HasForeignKey(g => g.FingerboardMaterialConstructionGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.NeckMaterial)
      .WithMany()
      .HasForeignKey(g => g.NeckMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.NeckMaterialConstructionGrade)
      .WithMany()
      .HasForeignKey(g => g.NeckMaterialConstructionGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.TopMaterial)
      .WithMany()
      .HasForeignKey(g => g.TopMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.TopMaterialConstructionGrade)
      .WithMany()
      .HasForeignKey(g => g.TopMaterialConstructionGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.BackMaterial)
      .WithMany()
      .HasForeignKey(g => g.BackMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BackMaterialConstructionGrade)
      .WithMany()
      .HasForeignKey(g => g.BackMaterialConstructionGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.SidesMaterial)
      .WithMany()
      .HasForeignKey(g => g.SidesMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.SidesMaterialConstructionGrade)
      .WithMany()
      .HasForeignKey(g => g.SidesMaterialConstructionGradeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(g => g.BridgeMaterial)
      .WithMany()
      .HasForeignKey(g => g.BridgeMaterialId)
      .OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(g => g.BridgeMaterialConstructionGrade)
      .WithMany()
      .HasForeignKey(g => g.BridgeMaterialConstructionGradeId)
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
