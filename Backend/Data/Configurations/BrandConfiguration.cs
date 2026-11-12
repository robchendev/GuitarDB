using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class BrandConfiguration : IEntityTypeConfiguration<Brand>
{
  public void Configure(EntityTypeBuilder<Brand> builder)
  {
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex("NormalizedName", nameof(Brand.CountryId))
      .IsUnique()
      .AreNullsDistinct(false);

    builder.Property(b => b.Name).HasMaxLength(100);
    builder.Property(b => b.Description).HasMaxLength(2000);

    builder.HasOne(b => b.Country)
      .WithMany(c => c.Brands)
      .HasForeignKey(b => b.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);
  }
}
