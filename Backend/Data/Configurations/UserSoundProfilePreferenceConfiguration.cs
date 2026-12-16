using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class UserSoundProfilePreferenceConfiguration : IEntityTypeConfiguration<UserSoundProfilePreference>
{
  public void Configure(EntityTypeBuilder<UserSoundProfilePreference> builder)
  {
    builder.HasKey(preference => preference.UserId);
    builder.HasOne<User>().WithOne().HasForeignKey<UserSoundProfilePreference>(preference => preference.UserId)
      .OnDelete(DeleteBehavior.Cascade);
    builder.Property(preference => preference.IsPrivate).HasDefaultValue(false);
    builder.ToTable(table => table.AddSoundProfileChecks("user_sound_profile_preferences"));
  }
}
