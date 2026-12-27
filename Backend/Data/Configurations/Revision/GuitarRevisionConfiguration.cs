using Backend.Data.Configurations.Property;
using Backend.Entities.Revision;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations.Revision;

public class GuitarRevisionConfiguration : IEntityTypeConfiguration<GuitarRevision>
{
  public void Configure(EntityTypeBuilder<GuitarRevision> builder)
  {
    GuitarPropertyConfiguration.ApplyCommonProperties(builder);
    GuitarRelationshipConfiguration.ApplyCommonRelationships(builder, "guitar_revisions_pickups", "GuitarRevisionId");
    builder.HasDiscriminator(r => r.GuitarType)
      .HasValue<AcousticGuitarRevision>(GuitarType.Acoustic)
      .HasValue<ClassicalGuitarRevision>(GuitarType.Classical)
      .HasValue<SolidBodyElectricGuitarRevision>(GuitarType.SolidBodyElectric)
      .HasValue<HollowOrSemiHollowElectricGuitarRevision>(GuitarType.HollowOrSemiHollowElectric);
    builder.HasOne(r => r.StringSet).WithMany().HasForeignKey(r => r.StringSetId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.TunerMachineHead).WithMany().HasForeignKey(r => r.TunerMachineHeadId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.Country).WithMany().HasForeignKey(r => r.CountryId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.Brand).WithMany().HasForeignKey(r => r.BrandId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.Luthier).WithMany().HasForeignKey(r => r.LuthierId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasOne(r => r.GuitarBodyShape).WithMany().HasForeignKey(r => r.GuitarBodyShapeId).OnDelete(DeleteBehavior.ClientSetNull);
    builder.HasIndex(r => r.GuitarId);
    builder.HasOne(r => r.Guitar).WithMany(g => g.Revisions).HasForeignKey(r => r.GuitarId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne(r => r.RevisionMetadata).WithOne(m => m.GuitarRevision)
      .HasForeignKey<GuitarRevision>(r => r.Id).OnDelete(DeleteBehavior.Cascade);
  }
}
