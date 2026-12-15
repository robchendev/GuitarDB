using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class MaterialRevisionConfiguration : IEntityTypeConfiguration<MaterialRevision>
{
  public void Configure(EntityTypeBuilder<MaterialRevision> builder)
  {
    builder.Property(r => r.Id).ValueGeneratedNever();
    builder.Property(r => r.Description).HasMaxLength(2000);
    builder.HasOne(r => r.Material)
      .WithMany(m => m.Revisions)
      .HasForeignKey(r => r.MaterialId)
      .OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata)
      .WithOne(m => m.MaterialRevision)
      .HasForeignKey<MaterialRevision>(r => r.Id)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
