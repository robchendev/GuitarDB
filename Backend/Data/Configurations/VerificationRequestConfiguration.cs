using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class VerificationRequestConfiguration : IEntityTypeConfiguration<VerificationRequest>
{
  public void Configure(EntityTypeBuilder<VerificationRequest> builder)
  {
    builder.Property(r => r.EntityType).HasMaxLength(20);
    builder.Property(r => r.EntityName).HasMaxLength(100);
    builder.Property(r => r.Proof).HasMaxLength(4000);
    builder.Property(r => r.Status).HasMaxLength(10);
    builder.HasOne(r => r.User).WithMany().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(r => r.ReviewedBy).WithMany().HasForeignKey(r => r.ReviewedById).OnDelete(DeleteBehavior.SetNull);
    builder.HasIndex(r => new { r.UserId, r.EntityType, r.EntityId }).IsUnique().HasFilter("status = 'Pending'");
    builder.HasIndex(r => new { r.Status, r.Id });
  }
}
