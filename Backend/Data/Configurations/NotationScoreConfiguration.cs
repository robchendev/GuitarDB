using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class NotationScoreConfiguration : IEntityTypeConfiguration<NotationScore>
{
  public void Configure(EntityTypeBuilder<NotationScore> builder)
  {
    builder.Property(e => e.CompressedData).HasColumnType("bytea");
    builder.HasOne(e => e.CreatedBy).WithMany().HasForeignKey(e => e.CreatedById).OnDelete(DeleteBehavior.SetNull);
    builder.HasIndex(e => e.CreatedById);
  }
}

public class TutorialNotationReferenceConfiguration : IEntityTypeConfiguration<TutorialNotationReference>
{
  public void Configure(EntityTypeBuilder<TutorialNotationReference> builder)
  {
    builder.HasKey(e => new { e.TutorialRevisionId, e.NotationScoreId });
    builder.HasOne(e => e.TutorialRevision).WithMany(e => e.NotationReferences)
      .HasForeignKey(e => e.TutorialRevisionId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(e => e.NotationScore).WithMany(e => e.References)
      .HasForeignKey(e => e.NotationScoreId).OnDelete(DeleteBehavior.Restrict);
  }
}
