namespace Backend.Entities;

public class DiscussionNotification
{
  public int Id { get; set; }
  public int RecipientId { get; set; }
  public int? ForumPostId { get; set; }
  public ForumPost? ForumPost { get; set; }
  public int? ReviewCommentId { get; set; }
  public ReviewComment? ReviewComment { get; set; }
  public bool Mentioned { get; set; }
  public bool Replied { get; set; }
  public bool Followed { get; set; }
  public bool ReviewCommented { get; set; }
  public DateTime CreatedAt { get; set; }
  public DateTime? ReadAt { get; set; }
}
