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
    builder.HasOne(r => r.Guitarist).WithMany(g => g.Revisions)
      .HasForeignKey(r => r.GuitaristId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata).WithOne(m => m.GuitaristRevision)
      .HasForeignKey<GuitaristRevision>(r => r.Id).OnDelete(DeleteBehavior.Cascade);
  }
}
