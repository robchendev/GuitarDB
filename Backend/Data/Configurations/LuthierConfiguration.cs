using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class LuthierConfiguration : IEntityTypeConfiguration<Luthier>
{
  public void Configure(EntityTypeBuilder<Luthier> builder)
  {
    // Luthier (composite unique on name, country)
    // TODO: Ensure this is handled in the service/repo layers
    builder
      .HasIndex(r => new { r.Name, r.CountryId })
      .IsUnique();

    builder.Property(b => b.Name).HasMaxLength(100);
    builder.Property(b => b.Description).HasMaxLength(2000);

    builder.HasOne(l => l.Country)
      .WithMany(c => c.Luthiers)
      .HasForeignKey(l => l.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);
  }
}
