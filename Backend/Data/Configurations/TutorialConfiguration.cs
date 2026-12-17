using Backend.Common;
using Backend.Entities;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class TutorialConfiguration : IEntityTypeConfiguration<Tutorial>
{
  public void Configure(EntityTypeBuilder<Tutorial> builder)
  {
    builder.Property(e => e.Name).HasMaxLength(200);
    builder.Property(e => e.Body).HasMaxLength(TutorialMarkdown.MaxBodyLength);
    builder.Property(e => e.RowVersion).IsRowVersion();
    builder.Property(e => e.SourceKey).HasMaxLength(500);
    builder.Property(e => e.SourceUrl).HasMaxLength(2000);
    builder.Property(e => e.SourceRevision).HasMaxLength(200);
    builder.HasIndex(e => e.SourceKey).IsUnique();
    builder.HasIndex(e => e.CreatedAt);
    builder.HasOne(e => e.CreatedBy).WithMany().HasForeignKey(e => e.CreatedById).OnDelete(DeleteBehavior.SetNull);
    builder.HasMany(e => e.Tags).WithMany().UsingEntity("TutorialTagLinks");
    builder.Navigation(e => e.Tags).AutoInclude();
  }
}

public class TutorialRevisionConfiguration : IEntityTypeConfiguration<TutorialRevision>
{
  public void Configure(EntityTypeBuilder<TutorialRevision> builder)
  {
    builder.Property(e => e.Name).HasMaxLength(200);
    builder.Property(e => e.Body).HasMaxLength(TutorialMarkdown.MaxBodyLength);
    builder.HasOne(e => e.RevisionMetadata).WithOne(e => e.TutorialRevision)
      .HasForeignKey<TutorialRevision>(e => e.Id).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(e => e.Tutorial).WithMany(e => e.Revisions)
      .HasForeignKey(e => e.TutorialId).OnDelete(DeleteBehavior.SetNull);
    builder.HasMany(e => e.Tags).WithMany().UsingEntity("TutorialRevisionTags");
    builder.Navigation(e => e.Tags).AutoInclude();
    builder.Navigation(e => e.NotationReferences).AutoInclude();
  }
}

public class TutorialTagConfiguration : IEntityTypeConfiguration<TutorialTag>
{
  public void Configure(EntityTypeBuilder<TutorialTag> builder)
  {
    builder.Property(e => e.Name).HasMaxLength(100);
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex("NormalizedName").IsUnique();
    builder.HasOne(e => e.Parent).WithMany(e => e.Children).HasForeignKey(e => e.ParentId).OnDelete(DeleteBehavior.Restrict);
  }
}

public class TutorialLikeConfiguration : IEntityTypeConfiguration<TutorialLike>
{
  public void Configure(EntityTypeBuilder<TutorialLike> builder)
  {
    builder.HasKey(e => new { e.TutorialId, e.UserId });
    builder.HasOne(e => e.Tutorial).WithMany(e => e.Likes).HasForeignKey(e => e.TutorialId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(e => e.User).WithMany().HasForeignKey(e => e.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(e => e.CreatedAt);
  }
}

public class TutorialImportRecordConfiguration : IEntityTypeConfiguration<TutorialImportRecord>
{
  public void Configure(EntityTypeBuilder<TutorialImportRecord> builder)
  {
    builder.HasKey(e => e.SourceKey);
    builder.Property(e => e.SourceKey).HasMaxLength(500);
    builder.HasOne(e => e.Tutorial).WithMany().HasForeignKey(e => e.TutorialId).OnDelete(DeleteBehavior.SetNull);
  }
}
