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

    // LuthierRevision > Luthier
    builder
      .HasOne(lr => lr.Luthier)
      .WithMany(l => l.Revisions)
      .HasForeignKey(lr => lr.LuthierId)
      .OnDelete(DeleteBehavior.SetNull);

    // LuthierRevision > RevisionMetadata
    builder
      .HasOne(lr => lr.RevisionMetadata)
      .WithOne(rm => rm.LuthierRevision)
      .HasForeignKey<LuthierRevision>(lr => lr.Id)
      .OnDelete(DeleteBehavior.Cascade); // Delete LuthierRevision if RevisionMetadata is deleted
    // EFcore sees RevisionMetadata as the principal, and LuthierMetadata as the dependent.
    // So if I want to delete LuthierRevision, I should delete the RevisionMetadata instead.
    // Doing so will delete the RevisionMetadata and then it will cascade and delete the LuthierRevision as well.
    // Deleting LuthierRevision is going to orphan the RevisionMetadata.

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
