using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class PickupRevisionConfiguration : IEntityTypeConfiguration<PickupRevision>
{
  public void Configure(EntityTypeBuilder<PickupRevision> builder)
  {
    builder.Property(r => r.Id).ValueGeneratedNever();
    builder.Property(r => r.Name).HasMaxLength(100);
    builder.Property(r => r.Description).HasMaxLength(2000);
    builder.Property(r => r.SensingTechnologies).HasColumnType("integer[]");
    builder.HasOne(r => r.Brand).WithMany()
      .HasForeignKey(r => r.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.Pickup).WithMany(p => p.Revisions)
      .HasForeignKey(r => r.PickupId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata).WithOne(m => m.PickupRevision)
      .HasForeignKey<PickupRevision>(r => r.Id).OnDelete(DeleteBehavior.Cascade);
  }
}
