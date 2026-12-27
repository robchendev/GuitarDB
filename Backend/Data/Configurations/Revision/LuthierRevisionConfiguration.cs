using Backend.Common;
using Backend.Entities;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class LuthierRevisionConfiguration : IEntityTypeConfiguration<LuthierRevision>
{
  public void Configure(EntityTypeBuilder<LuthierRevision> builder)
  {
    builder.HasOne(lr => lr.Country)
      .WithMany()
      .HasForeignKey(lr => lr.CountryId)
      .OnDelete(DeleteBehavior.ClientSetNull);

    builder.HasIndex(lr => lr.LuthierId);

    builder
      .HasOne(lr => lr.Luthier)
      .WithMany(l => l.Revisions)
      .HasForeignKey(lr => lr.LuthierId)
      .OnDelete(DeleteBehavior.SetNull);

    builder
      .HasOne(lr => lr.RevisionMetadata)
      .WithOne(rm => rm.LuthierRevision)
      .HasForeignKey<LuthierRevision>(lr => lr.Id)
      .OnDelete(DeleteBehavior.Cascade);

    builder.OwnsMany(lr => lr.Websites, links =>
    {
      links.ToTable("luthier_revisions_websites", t =>
        t.HasCheckConstraint("ck_luthier_revisions_websites_position", $"position >= 0 AND position < {ExternalLink.MaxWebsites}"));
      links.WithOwner().HasForeignKey("LuthierRevisionId");
      links.HasKey("LuthierRevisionId", nameof(LuthierWebsite.Position));
      links.Property(w => w.Position).ValueGeneratedNever();
      links.Property(w => w.Url).HasMaxLength(ExternalLink.MaxUrlLength).IsRequired();
    });
  }
}
