using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

public class DiscussionConfiguration :
  IEntityTypeConfiguration<ForumThread>, IEntityTypeConfiguration<ForumPost>, IEntityTypeConfiguration<ReviewComment>,
  IEntityTypeConfiguration<DiscussionNotification>, IEntityTypeConfiguration<DiscussionFollow>,
  IEntityTypeConfiguration<TutorialComment>
{
  public void Configure(EntityTypeBuilder<ForumThread> builder)
  {
    builder.Property(thread => thread.Title).HasMaxLength(ForumThread.TitleLimit);
    builder.HasIndex(thread => thread.Boards).HasMethod("gin");
    builder.HasMany(thread => thread.Posts).WithOne(post => post.Thread)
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
    builder.HasOne(comment => comment.Review).WithMany()
      .HasForeignKey(comment => comment.ReviewId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(comment => new { comment.ReviewId, comment.Number }).IsUnique();
  }

  public void Configure(EntityTypeBuilder<TutorialComment> builder)
  {
    ConfigurePost(builder);
    builder.HasOne(comment => comment.Tutorial).WithMany(tutorial => tutorial.Comments)
      .HasForeignKey(comment => comment.TutorialId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(comment => new { comment.TutorialId, comment.Number }).IsUnique();
  }

  public void Configure(EntityTypeBuilder<DiscussionNotification> builder)
  {
    builder.HasOne<User>().WithMany().HasForeignKey(item => item.RecipientId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(item => item.ForumPost).WithMany().HasForeignKey(item => item.ForumPostId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne(item => item.ReviewComment).WithMany().HasForeignKey(item => item.ReviewCommentId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(item => new { item.RecipientId, item.Id });
    builder.HasIndex(item => item.RecipientId).HasFilter("read_at IS NULL");
    builder.ToTable(table => table.HasCheckConstraint("ck_discussion_notifications_source",
      "(forum_post_id IS NULL) <> (review_comment_id IS NULL)"));
  }

  public void Configure(EntityTypeBuilder<DiscussionFollow> builder)
  {
    builder.HasOne<User>().WithMany().HasForeignKey(item => item.UserId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne<ForumThread>().WithMany().HasForeignKey(item => item.ForumThreadId).OnDelete(DeleteBehavior.Cascade);
    builder.HasOne<GuitarReview>().WithMany().HasForeignKey(item => item.GuitarReviewId).OnDelete(DeleteBehavior.Cascade);
    builder.HasIndex(item => new { item.ForumThreadId, item.UserId }).IsUnique().HasFilter("forum_thread_id IS NOT NULL");
    builder.HasIndex(item => new { item.GuitarReviewId, item.UserId }).IsUnique().HasFilter("guitar_review_id IS NOT NULL");
    builder.ToTable(table => table.HasCheckConstraint("ck_discussion_follows_target",
      "(forum_thread_id IS NULL) <> (guitar_review_id IS NULL)"));
  }

  private static void ConfigurePost<TPost>(EntityTypeBuilder<TPost> builder) where TPost : DiscussionPost
  {
    builder.Property(post => post.Body).HasMaxLength(DiscussionPost.BodyLimit);
    builder.HasOne(post => post.Author).WithMany()
      .HasForeignKey(post => post.AuthorId).OnDelete(DeleteBehavior.SetNull);
    builder.HasOne<TPost>().WithMany()
      .HasForeignKey(post => post.ReplyToId).OnDelete(DeleteBehavior.SetNull);
  }
}
