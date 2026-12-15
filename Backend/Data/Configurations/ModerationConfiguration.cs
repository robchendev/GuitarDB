using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class ModerationConfiguration : IEntityTypeConfiguration<ModerationSettings>,
  IEntityTypeConfiguration<ModerationAudit>, IEntityTypeConfiguration<GuitaristAccountLink>,
  IEntityTypeConfiguration<GuitaristLinkRequest>
{
  public void Configure(EntityTypeBuilder<ModerationSettings> builder)
  {
    builder.ToTable(t => t.HasCheckConstraint("ck_moderation_settings_singleton", "id = 1"));
    builder.Property(s => s.RowVersion).IsRowVersion();
    builder.HasData(new ModerationSettings { Id = 1 });
  }

  public void Configure(EntityTypeBuilder<ModerationAudit> builder)
  {
    builder.Property(a => a.Action).HasMaxLength(100);
    builder.Property(a => a.TargetType).HasMaxLength(30);
    builder.HasOne(a => a.Actor).WithMany().HasForeignKey(a => a.ActorId).OnDelete(DeleteBehavior.SetNull);
  }

  public void Configure(EntityTypeBuilder<GuitaristAccountLink> builder)
  {
    builder.HasKey(l => l.UserId);
    builder.HasIndex(l => l.GuitaristId).IsUnique();
    builder.HasOne(l => l.User).WithMany().HasForeignKey(l => l.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(l => l.Guitarist).WithMany().HasForeignKey(l => l.GuitaristId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(l => l.LinkedBy).WithMany().HasForeignKey(l => l.LinkedById).OnDelete(DeleteBehavior.SetNull);
  }

  public void Configure(EntityTypeBuilder<GuitaristLinkRequest> builder)
  {
    builder.Property(r => r.Proof).HasMaxLength(4000);
    builder.Property(r => r.Status).HasConversion<string>().HasMaxLength(10);
    builder.Property(r => r.RowVersion).IsRowVersion();
    builder.HasOne(r => r.User).WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(r => r.Guitarist).WithMany().HasForeignKey(r => r.GuitaristId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(r => r.ReviewedBy).WithMany().HasForeignKey(r => r.ReviewedById).OnDelete(DeleteBehavior.SetNull);
    builder.HasIndex(r => new { r.UserId, r.GuitaristId }).IsUnique().HasFilter("status = 'Pending'");
    builder.HasIndex(r => new { r.Status, r.Id });
  }
}
