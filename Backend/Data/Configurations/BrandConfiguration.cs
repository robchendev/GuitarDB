using Backend.Common;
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

    builder.OwnsMany(b => b.Websites, links =>
    {
      links.ToTable("brands_websites", t =>
        t.HasCheckConstraint("ck_brands_websites_position", $"position >= 0 AND position < {ExternalLink.MaxWebsites}"));
      links.WithOwner().HasForeignKey("BrandId");
      links.HasKey("BrandId", nameof(BrandWebsite.Position));
      links.Property(l => l.Position).ValueGeneratedNever();
      links.Property(l => l.Url).HasMaxLength(ExternalLink.MaxUrlLength).IsRequired();
    });
  }
}
