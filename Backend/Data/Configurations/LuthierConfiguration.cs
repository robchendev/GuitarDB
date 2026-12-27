using Backend.Common;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class LuthierConfiguration : IEntityTypeConfiguration<Luthier>
{
  public void Configure(EntityTypeBuilder<Luthier> builder)
  {
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex("NormalizedName", nameof(Luthier.CountryId))
      .IsUnique()
      .AreNullsDistinct(false);

    builder.Property(b => b.Name).HasMaxLength(100);
    builder.Property(b => b.Description).HasMaxLength(2000);

    builder.HasOne(l => l.Country)
      .WithMany(c => c.Luthiers)
      .HasForeignKey(l => l.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.OwnsMany(l => l.Websites, links =>
    {
      links.ToTable("luthiers_websites", t =>
        t.HasCheckConstraint("ck_luthiers_websites_position", $"position >= 0 AND position < {ExternalLink.MaxWebsites}"));
      links.WithOwner().HasForeignKey("LuthierId");
      links.HasKey("LuthierId", nameof(LuthierWebsite.Position));
      links.Property(w => w.Position).ValueGeneratedNever();
      links.Property(w => w.Url).HasMaxLength(ExternalLink.MaxUrlLength).IsRequired();
    });
  }
}
