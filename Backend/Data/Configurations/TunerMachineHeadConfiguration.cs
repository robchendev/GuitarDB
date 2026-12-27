using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class TunerMachineHeadConfiguration : IEntityTypeConfiguration<TunerMachineHead>
{
  public void Configure(EntityTypeBuilder<TunerMachineHead> builder)
  {
    builder.Property(t => t.Name).HasMaxLength(100);
    builder.Property(t => t.Description).HasMaxLength(2000);
    builder.Property(t => t.RowVersion).IsRowVersion();
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex(nameof(TunerMachineHead.BrandId), "NormalizedName").IsUnique().AreNullsDistinct(false);
    builder.HasOne(t => t.Brand).WithMany(b => b.TunerMachineHeads)
      .HasForeignKey(t => t.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
  }
}
