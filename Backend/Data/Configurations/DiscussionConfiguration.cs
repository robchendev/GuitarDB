using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class DiscussionConfiguration :
  IEntityTypeConfiguration<ForumThread>, IEntityTypeConfiguration<ForumPost>, IEntityTypeConfiguration<ReviewComment>
{
  public void Configure(EntityTypeBuilder<ForumThread> builder)
  {
    builder.Property(thread => thread.Title).HasMaxLength(ForumThread.TitleLimit);
    builder.HasIndex(thread => thread.Boards).HasMethod("gin");
    builder.HasMany(thread => thread.Posts).WithOne()
      .HasForeignKey(post => post.ThreadId).OnDelete(DeleteBehavior.Cascade);
  }

  public void Configure(EntityTypeBuilder<ForumPost> builder)
  {
    ConfigurePost(builder);
    builder.HasIndex(post => new { post.ThreadId, post.Number }).IsUnique();
  }

  public void Configure(EntityTypeBuilder<ReviewComment> builder)
  {
    ConfigurePost(builder);
    builder.HasOne<GuitarReview>().WithMany()
      .HasForeignKey(comment => comment.ReviewId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(comment => new { comment.ReviewId, comment.Number }).IsUnique();
  }

  private static void ConfigurePost<TPost>(EntityTypeBuilder<TPost> builder) where TPost : DiscussionPost
  {
    builder.Property(post => post.Body).HasMaxLength(DiscussionPost.BodyLimit);
    builder.HasOne(post => post.Author).WithMany()
      .HasForeignKey(post => post.AuthorId).OnDelete(DeleteBehavior.SetNull);
  }
}
