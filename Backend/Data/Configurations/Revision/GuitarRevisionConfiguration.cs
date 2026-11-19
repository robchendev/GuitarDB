using Backend.Data.Configurations.Property;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class GuitarRevisionConfiguration : IEntityTypeConfiguration<GuitarRevision>
{
  public void Configure(EntityTypeBuilder<GuitarRevision> builder)
  {
    GuitarPropertyConfiguration.ApplyCommonProperties(builder);
    GuitarRelationshipConfiguration.ApplyCommonRelationships(builder);

    builder.ToTable(t =>
    {
      t.HasCheckConstraint("ck_guitar_revision_brand_target", "brand_id IS NULL OR brand_revision_id IS NULL");
      t.HasCheckConstraint("ck_guitar_revision_luthier_target", "luthier_id IS NULL OR luthier_revision_id IS NULL");
    });
    builder.HasOne(r => r.BrandRevision).WithMany().HasForeignKey(r => r.BrandRevisionId).OnDelete(DeleteBehavior.Restrict);
    builder.HasOne(r => r.LuthierRevision).WithMany().HasForeignKey(r => r.LuthierRevisionId).OnDelete(DeleteBehavior.Restrict);

    builder.HasOne(gr => gr.Country)
      .WithMany()
      .HasForeignKey(gr => gr.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(gr => gr.Brand)
      .WithMany()
      .HasForeignKey(gr => gr.BrandId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(gr => gr.Luthier)
      .WithMany()
      .HasForeignKey(gr => gr.LuthierId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(gr => gr.GuitarType)
      .WithMany()
      .HasForeignKey(gr => gr.GuitarTypeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(gr => gr.GuitarBodyShape)
      .WithMany()
      .HasForeignKey(gr => gr.GuitarBodyShapeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasOne(gr => gr.GuitarBracingType)
      .WithMany()
      .HasForeignKey(gr => gr.GuitarBracingTypeId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasIndex(gr => gr.GuitarId);

    // GuitarRevision > Guitar
    builder
      .HasOne(gr => gr.Guitar)
      .WithMany(g => g.Revisions)
      .HasForeignKey(gr => gr.GuitarId)
      .OnDelete(DeleteBehavior.SetNull);

    // GuitarRevision - RevisionMetadata
    builder
      .HasOne(gr => gr.RevisionMetadata)
      .WithOne(rm => rm.GuitarRevision)
      .HasForeignKey<GuitarRevision>(gr => gr.Id)
      .OnDelete(DeleteBehavior.Cascade); // Delete GuitarRevision if RevisionMetadata is deleted
    // EFcore sees RevisionMetadata as the principal, and GuitarMetadata as the dependent.
    // So if I want to delete GuitarRevision, I should delete the RevisionMetadata instead.
    // Doing so will delete the RevisionMetadata and then it will cascade and delete the GuitarRevision as well.
    // Deleting GuitarRevision is going to orphan the RevisionMetadata.
  }
}
