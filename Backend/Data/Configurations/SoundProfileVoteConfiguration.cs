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
  }
}
