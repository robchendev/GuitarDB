namespace Backend.Entities;

public class DiscussionFollow
{
  public int Id { get; set; }
  public int UserId { get; set; }
  public int? ForumThreadId { get; set; }
  public int? GuitarReviewId { get; set; }
}
