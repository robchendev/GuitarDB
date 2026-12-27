using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class GuitarSoundProfileSummaryConfiguration : IEntityTypeConfiguration<GuitarSoundProfileSummary>
{
  public void Configure(EntityTypeBuilder<GuitarSoundProfileSummary> builder)
  {
    builder.ToTable("guitar_sound_profile_summaries");
    builder.HasKey(summary => summary.GuitarId);
    builder.Property(summary => summary.GuitarId).ValueGeneratedNever();
    builder.HasOne(summary => summary.Guitar).WithOne(guitar => guitar.SoundProfileSummary)
      .HasForeignKey<GuitarSoundProfileSummary>(summary => summary.GuitarId).OnDelete(DeleteBehavior.Cascade);
  }
}
