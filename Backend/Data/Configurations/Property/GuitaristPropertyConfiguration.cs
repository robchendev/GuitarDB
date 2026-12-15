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
    if (typeof(T) == typeof(Entities.Guitarist))
    {
      builder.Property<string>("NormalizedName").HasComputedColumnSql("lower(btrim(name))", stored: true);
      builder.HasIndex("NormalizedName");
    }
    builder.HasOne(g => g.Country).WithMany().HasForeignKey(g => g.CountryId).OnDelete(DeleteBehavior.Restrict);

    builder.OwnsMany(g => g.Websites, links =>
    {
      links.ToTable($"{table}_websites", t =>
        t.HasCheckConstraint($"ck_{table}_websites_position", "position >= 0 AND position < 10"));
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristWebsite.Position));
      links.Property(l => l.Position).ValueGeneratedNever();
      links.Property(l => l.Url).HasMaxLength(2048).IsRequired();
    });
    builder.OwnsMany(g => g.Platforms, links =>
    {
      links.ToTable($"{table}_platforms", t =>
        t.HasCheckConstraint($"ck_{table}_platforms_position", "position >= 0 AND position < 100"));
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristPlatform.Position));
      links.Property(l => l.Position).ValueGeneratedNever();
      links.Property(l => l.Platform).HasMaxLength(100).IsRequired();
      links.Property(l => l.Url).HasMaxLength(2048).IsRequired();
    });

    builder.OwnsMany(g => g.Guitars, links =>
    {
      links.ToTable($"{table}_guitars", t =>
        t.HasCheckConstraint($"ck_{table}_guitars_dates", "start_date <= end_date"));
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristGuitar.GuitarId));
      links.HasOne(l => l.Guitar).WithMany().HasForeignKey(l => l.GuitarId).OnDelete(DeleteBehavior.Restrict);
      var ownerColumn = ownerKey == "GuitaristId" ? "guitarist_id" : "guitarist_revision_id";
      // The migration adds deferred uniqueness so retained links can exchange the primary flag in one save.
      links.Property<int?>("PrimaryOwnerId")
        .HasComputedColumnSql($"CASE WHEN is_primary THEN {ownerColumn} END", stored: true);
    });
    builder.OwnsMany(g => g.Brands, links =>
    {
      links.ToTable($"{table}_brands", t =>
        t.HasCheckConstraint($"ck_{table}_brands_dates", "start_date <= end_date"));
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristBrand.BrandId));
      links.HasOne(l => l.Brand).WithMany().HasForeignKey(l => l.BrandId).OnDelete(DeleteBehavior.Restrict);
    });
    builder.OwnsMany(g => g.Luthiers, links =>
    {
      links.ToTable($"{table}_luthiers", t =>
        t.HasCheckConstraint($"ck_{table}_luthiers_dates", "start_date <= end_date"));
      links.WithOwner().HasForeignKey(ownerKey);
      links.HasKey(ownerKey, nameof(Entities.GuitaristLuthier.LuthierId));
      links.HasOne(l => l.Luthier).WithMany().HasForeignKey(l => l.LuthierId).OnDelete(DeleteBehavior.Restrict);
    });
  }
}
