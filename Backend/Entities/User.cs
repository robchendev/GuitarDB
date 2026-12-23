using Microsoft.AspNetCore.Identity;

namespace Backend.Entities;

public class User : IdentityUser<int>
{
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
  public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
  public DateTime? UsernameUpdatedAt { get; set; }

  public int? UpdatedById { get; set; }

  public User? UpdatedBy { get; set; }
  public ICollection<UserRole> UserRoles { get; set; } = [];
  public bool CanEdit { get; set; } = true;
  public bool CanVote { get; set; } = true;
  public bool CanReview { get; set; } = true;
  public bool CanPostInForum { get; set; } = true;
  public bool CountVotes { get; set; } = true;
  public bool ShowGuitaristLink { get; set; }
  public bool NotifyMentions { get; set; } = true;
  public bool NotifyReplies { get; set; } = true;
  public bool NotifyReviewComments { get; set; } = true;
}
