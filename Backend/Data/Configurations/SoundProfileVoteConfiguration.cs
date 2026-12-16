using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class SoundProfileVoteConfiguration : IEntityTypeConfiguration<SoundProfileVote>
{
  public void Configure(EntityTypeBuilder<SoundProfileVote> builder)
  {
    builder.HasOne(v => v.Guitar)
      .WithMany(g => g.SoundProfileVotes)
      .HasForeignKey(v => v.GuitarId)
      .OnDelete(DeleteBehavior.Cascade);

    builder.HasOne(v => v.User).WithMany().HasForeignKey(v => v.UserId)
      .OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(v => new { v.GuitarId, v.UserId }).IsUnique();
    builder.ToTable(table => table.AddSoundProfileChecks("sound_profile_votes"));
  }
}
