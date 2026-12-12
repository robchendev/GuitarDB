using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class SoundProfileVoteConfiguration : IEntityTypeConfiguration<SoundProfileVote>
{
  public void Configure(EntityTypeBuilder<SoundProfileVote> builder)
  {
    builder.Property(v => v.Review).HasMaxLength(SoundProfileVote.MaxReviewLength);
    builder.HasOne(v => v.Guitar)
      .WithMany(g => g.SoundProfileVotes)
      .HasForeignKey(v => v.GuitarId)
      .OnDelete(DeleteBehavior.Cascade);

    builder.HasOne(v => v.User).WithMany().HasForeignKey(v => v.UserId)
      .OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(v => new { v.GuitarId, v.UserId }).IsUnique();
    builder.ToTable(table =>
    {
      foreach (var column in new[] { "tone", "sustain", "attack", "note_separation", "overtones", "fullness", "dynamic_range", "acoustic_volume" })
        table.HasCheckConstraint($"ck_sound_profile_votes_{column}", $"{column} BETWEEN 0 AND 10");
      table.HasCheckConstraint("ck_sound_profile_votes_answered",
        "COALESCE(tone, sustain, attack, note_separation, overtones, fullness, dynamic_range, acoustic_volume) IS NOT NULL OR COALESCE(review ~ '[^[:space:]]', FALSE)");
    });
  }
}
