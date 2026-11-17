using Backend.Entities.Abstract;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Property;

internal static class GuitaristPropertyConfiguration
{
  public static void Apply<T>(EntityTypeBuilder<T> builder, string table, string ownerKey)
    where T : BaseGuitaristEntity
  {
    builder.ToTable(table, t => t.HasCheckConstraint($"ck_{table}_gender", "gender IN (1, 2, 3)"));
    builder.Property(g => g.Name).HasMaxLength(100).IsRequired();
    builder.Property(g => g.Description).HasMaxLength(2000);
    builder.Property(g => g.Gender).HasColumnType("smallint");
    builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(btrim(name))", stored: true);
    builder.HasIndex("NormalizedName");
    builder.HasOne(g => g.Country).WithMany().HasForeignKey(g => g.CountryId).OnDelete(DeleteBehavior.Restrict);

    builder.OwnsMany(g => g.Guitars, links =>
    {
      links.ToTable($"{table}_guitars");
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristGuitar.GuitarId));
      links.HasOne(l => l.Guitar).WithMany().HasForeignKey(l => l.GuitarId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.OwnsMany(g => g.Brands, links =>
    {
      links.ToTable($"{table}_brands");
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristBrand.BrandId));
      links.HasOne(l => l.Brand).WithMany().HasForeignKey(l => l.BrandId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.OwnsMany(g => g.Luthiers, links =>
    {
      links.ToTable($"{table}_luthiers");
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristLuthier.LuthierId));
      links.HasOne(l => l.Luthier).WithMany().HasForeignKey(l => l.LuthierId).OnDelete(DeleteBehavior.Restrict);
    });
  }
}
