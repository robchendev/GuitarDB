using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class GuitarReviewConfiguration : IEntityTypeConfiguration<GuitarReview>
{
  public void Configure(EntityTypeBuilder<GuitarReview> builder)
  {
    builder.Property(review => review.Review).HasMaxLength(GuitarReview.MaxReviewLength);
    builder.Property(review => review.RowVersion).IsRowVersion();
    builder.HasOne<Guitar>().WithMany().HasForeignKey(review => review.GuitarId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(review => review.User).WithMany().HasForeignKey(review => review.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(review => new { review.GuitarId, review.UserId }).IsUnique();
    builder.HasIndex(review => new { review.UpdatedAt, review.UserId }).IsDescending(true, true);
    builder.ToTable(table => table.HasCheckConstraint("ck_guitar_reviews_nonempty", "review ~ '[^[:space:]]'"));
  }
}
