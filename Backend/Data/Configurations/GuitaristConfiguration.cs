using Backend.Data.Configurations.Property;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class GuitaristConfiguration : IEntityTypeConfiguration<Guitarist>
{
  public void Configure(EntityTypeBuilder<Guitarist> builder)
    => GuitaristPropertyConfiguration.Apply(builder, "guitarists", "GuitaristId");
}
