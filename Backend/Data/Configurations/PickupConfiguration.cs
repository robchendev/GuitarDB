using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class PickupConfiguration : IEntityTypeConfiguration<Pickup>
{
  public void Configure(EntityTypeBuilder<Pickup> builder)
  {
    builder.Property(p => p.LegacyMaker).HasMaxLength(100);
    builder.Property(p => p.Name).HasMaxLength(100);
    builder.Property(p => p.Description).HasMaxLength(2000);
    builder.Property(p => p.Type).IsRequired();
    builder.Property(p => p.RowVersion).IsRowVersion();
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex(nameof(Pickup.BrandId), "NormalizedName").IsUnique();
    builder.HasOne(p => p.Brand).WithMany(b => b.Pickups)
      .HasForeignKey(p => p.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
  }
}
