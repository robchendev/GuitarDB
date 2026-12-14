using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class PickupConfiguration : IEntityTypeConfiguration<Pickup>
{
  public void Configure(EntityTypeBuilder<Pickup> builder)
  {
    builder.Property(p => p.Maker).HasMaxLength(100);
    builder.Property(p => p.Name).HasMaxLength(100);
    builder.Property(p => p.Description).HasMaxLength(2000);
    builder.Property(p => p.Type).IsRequired();
    builder.Property(p => p.RowVersion).IsRowVersion();
    builder.Property<string>("NormalizedMaker").HasComputedColumnSql("lower(maker)", stored: true);
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex("NormalizedMaker", "NormalizedName").IsUnique();
  }
}
