using Backend.Entities.Abstract;

namespace Backend.Entities;

public abstract class DiscussionPost : BaseEntity
{
  public const int BodyLimit = 32_768;

  public int Number { get; set; }
  public int? AuthorId { get; set; }
  public User? Author { get; set; }
  public int? ReplyToId { get; set; }
  public string Body { get; set; } = string.Empty;
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public DateTime? EditedAt { get; set; }
  public bool IsHidden { get; set; }
}

public class ForumPost : DiscussionPost
{
  public int ThreadId { get; set; }
  public ForumThread Thread { get; set; } = null!;
}

public class ReviewComment : DiscussionPost
{
  public int ReviewId { get; set; }
  public GuitarReview Review { get; set; } = null!;
}

public class TutorialComment : DiscussionPost
{
  public int TutorialId { get; set; }
  public Tutorial Tutorial { get; set; } = null!;
}
