using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class MaterialConfiguration : IEntityTypeConfiguration<Material>
{
  public void Configure(EntityTypeBuilder<Material> builder)
  {
    builder.Property(m => m.Description).HasMaxLength(2000);
    builder.Property(m => m.IsLocked).HasDefaultValue(false);
    builder.Property(m => m.RowVersion).IsRowVersion();
  }
}
