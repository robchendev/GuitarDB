using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class StringSetConfiguration : IEntityTypeConfiguration<StringSet>
{
  public void Configure(EntityTypeBuilder<StringSet> builder)
  {
    builder.Property(s => s.Name).HasMaxLength(100);
    builder.Property(s => s.WrapMaterial).HasMaxLength(100);
    builder.Property(s => s.Gauge).HasMaxLength(50);
    builder.Property(s => s.Description).HasMaxLength(2000);
    builder.Property(s => s.RowVersion).IsRowVersion();
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(name)", stored: true);
    builder.HasIndex(nameof(StringSet.BrandId), "NormalizedName").IsUnique().AreNullsDistinct(false);
    builder.HasOne(s => s.Brand).WithMany(b => b.StringSets)
      .HasForeignKey(s => s.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
  }
}
