using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class UserVerificationConfiguration : IEntityTypeConfiguration<UserGuitarVerification>,
  IEntityTypeConfiguration<UserBrandVerification>, IEntityTypeConfiguration<UserLuthierVerification>,
  IEntityTypeConfiguration<UserGuitaristVerification>
{
  private static void Common<T>(EntityTypeBuilder<T> builder) where T : UserVerification
  {
    builder.HasOne(v => v.User).WithMany().HasForeignKey(v => v.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(v => v.GrantedBy).WithMany().HasForeignKey(v => v.GrantedById).OnDelete(DeleteBehavior.SetNull);
  }

  public void Configure(EntityTypeBuilder<UserGuitarVerification> builder)
  {
    Common(builder);
    builder.HasKey(v => new { v.UserId, v.GuitarId });
    builder.HasOne(v => v.Guitar).WithMany().HasForeignKey(v => v.GuitarId).OnDelete(DeleteBehavior.Cascade);
  }
  public void Configure(EntityTypeBuilder<UserBrandVerification> builder)
  {
    Common(builder);
    builder.HasKey(v => new { v.UserId, v.BrandId });
    builder.HasOne(v => v.Brand).WithMany().HasForeignKey(v => v.BrandId).OnDelete(DeleteBehavior.Cascade);
  }
  public void Configure(EntityTypeBuilder<UserLuthierVerification> builder)
  {
    Common(builder);
    builder.HasKey(v => new { v.UserId, v.LuthierId });
    builder.HasOne(v => v.Luthier).WithMany().HasForeignKey(v => v.LuthierId).OnDelete(DeleteBehavior.Cascade);
  }
  public void Configure(EntityTypeBuilder<UserGuitaristVerification> builder)
  {
    Common(builder);
    builder.HasKey(v => new { v.UserId, v.GuitaristId });
    builder.HasOne(v => v.Guitarist).WithMany().HasForeignKey(v => v.GuitaristId).OnDelete(DeleteBehavior.Cascade);
    builder.Property(v => v.OrdinaryGrant).HasDefaultValue(true).HasSentinel(true);
    builder.HasIndex(v => v.UserId).IsUnique().HasFilter("linked_account");
    builder.HasIndex(v => v.GuitaristId);
    builder.HasIndex(v => v.GuitaristId, "LinkedGuitarist")
      .HasDatabaseName("ux_user_guitarist_verifications_linked_guitarist").IsUnique().HasFilter("linked_account");
    builder.ToTable(table => table.HasCheckConstraint("ck_guitarist_verification_authority", "linked_account OR ordinary_grant"));
  }
}
