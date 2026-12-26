using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class TunerMachineHeadRevisionConfiguration : IEntityTypeConfiguration<TunerMachineHeadRevision>
{
  public void Configure(EntityTypeBuilder<TunerMachineHeadRevision> builder)
  {
    builder.Property(r => r.Id).ValueGeneratedNever();
    builder.Property(r => r.Name).HasMaxLength(100);
    builder.Property(r => r.Description).HasMaxLength(2000);
    builder.HasOne(r => r.Brand).WithMany()
      .HasForeignKey(r => r.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.TunerMachineHead).WithMany(t => t.Revisions)
      .HasForeignKey(r => r.TunerMachineHeadId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata).WithOne(m => m.TunerMachineHeadRevision)
      .HasForeignKey<TunerMachineHeadRevision>(r => r.Id).OnDelete(DeleteBehavior.Cascade);
  }
}
