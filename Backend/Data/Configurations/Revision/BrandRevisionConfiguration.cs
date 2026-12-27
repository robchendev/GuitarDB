using Backend.Common;
using Backend.Entities;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class BrandRevisionConfiguration : IEntityTypeConfiguration<BrandRevision>
{
  public void Configure(EntityTypeBuilder<BrandRevision> builder)
  {
    builder.HasOne(br => br.Country)
      .WithMany()
      .HasForeignKey(br => br.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasIndex(br => br.BrandId);

    builder
      .HasOne(br => br.Brand)
      .WithMany(b => b.Revisions)
      .HasForeignKey(br => br.BrandId)
      .OnDelete(DeleteBehavior.SetNull);

    builder
      .HasOne(br => br.RevisionMetadata)
      .WithOne(rm => rm.BrandRevision)
      .HasForeignKey<BrandRevision>(br => br.Id)
      .OnDelete(DeleteBehavior.Cascade);

    builder.OwnsMany(br => br.Websites, links =>
    {
      links.ToTable("brand_revisions_websites", t =>
        t.HasCheckConstraint("ck_brand_revisions_websites_position", $"position >= 0 AND position < {ExternalLink.MaxWebsites}"));
      links.WithOwner().HasForeignKey("BrandRevisionId");
      links.HasKey("BrandRevisionId", nameof(BrandWebsite.Position));
      links.Property(l => l.Position).ValueGeneratedNever();
      links.Property(l => l.Url).HasMaxLength(ExternalLink.MaxUrlLength).IsRequired();
    });
  }
}
