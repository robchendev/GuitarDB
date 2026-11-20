using Backend.Data.Configurations.Property;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class GuitaristRevisionConfiguration : IEntityTypeConfiguration<GuitaristRevision>
{
  public void Configure(EntityTypeBuilder<GuitaristRevision> builder)
  {
    GuitaristPropertyConfiguration.Apply(builder, "guitarist_revisions", "GuitaristRevisionId");
    builder.OwnsMany(r => r.PendingGuitars, links =>
    {
      links.ToTable("guitarist_revision_pending_guitars");
      links.WithOwner().HasForeignKey("GuitaristRevisionId");
      links.HasKey("GuitaristRevisionId", nameof(GuitaristPendingGuitar.RevisionId));
      links.HasOne(l => l.Revision).WithMany().HasForeignKey(l => l.RevisionId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.OwnsMany(r => r.PendingBrands, links =>
    {
      links.ToTable("guitarist_revision_pending_brands");
      links.WithOwner().HasForeignKey("GuitaristRevisionId");
      links.HasKey("GuitaristRevisionId", nameof(GuitaristPendingBrand.RevisionId));
      links.HasOne(l => l.Revision).WithMany().HasForeignKey(l => l.RevisionId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.OwnsMany(r => r.PendingLuthiers, links =>
    {
      links.ToTable("guitarist_revision_pending_luthiers");
      links.WithOwner().HasForeignKey("GuitaristRevisionId");
      links.HasKey("GuitaristRevisionId", nameof(GuitaristPendingLuthier.RevisionId));
      links.HasOne(l => l.Revision).WithMany().HasForeignKey(l => l.RevisionId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.HasOne(r => r.Guitarist).WithMany(g => g.Revisions)
      .HasForeignKey(r => r.GuitaristId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata).WithOne(m => m.GuitaristRevision)
      .HasForeignKey<GuitaristRevision>(r => r.Id).OnDelete(DeleteBehavior.Cascade);
  }
}
