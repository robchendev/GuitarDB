using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class StringSetRevisionConfiguration : IEntityTypeConfiguration<StringSetRevision>
{
  public void Configure(EntityTypeBuilder<StringSetRevision> builder)
  {
    builder.Property(r => r.Id).ValueGeneratedNever();
    builder.Property(r => r.Name).HasMaxLength(100);
    builder.Property(r => r.WrapMaterial).HasMaxLength(100);
    builder.Property(r => r.Gauge).HasMaxLength(50);
    builder.Property(r => r.Description).HasMaxLength(2000);
    builder.HasOne(r => r.Brand).WithMany()
      .HasForeignKey(r => r.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.StringSet).WithMany(s => s.Revisions)
      .HasForeignKey(r => r.StringSetId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata).WithOne(m => m.StringSetRevision)
      .HasForeignKey<StringSetRevision>(r => r.Id).OnDelete(DeleteBehavior.Cascade);
  }
}
