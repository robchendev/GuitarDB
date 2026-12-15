using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class MaterialConstructionGradeRevisionConfiguration : IEntityTypeConfiguration<MaterialConstructionGradeRevision>
{
  public void Configure(EntityTypeBuilder<MaterialConstructionGradeRevision> builder)
  {
    builder.Property(r => r.Id).ValueGeneratedNever();
    builder.Property(r => r.Description).HasMaxLength(2000);
    builder.HasOne(r => r.MaterialConstructionGrade)
      .WithMany(m => m.Revisions)
      .HasForeignKey(r => r.MaterialConstructionGradeId)
      .OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata)
      .WithOne(m => m.MaterialConstructionGradeRevision)
      .HasForeignKey<MaterialConstructionGradeRevision>(r => r.Id)
      .OnDelete(DeleteBehavior.Cascade);
  }
}
