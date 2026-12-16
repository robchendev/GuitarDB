using Backend.Common.Interfaces;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;

namespace Backend.Entities;

public class Tutorial : BaseTutorialEntity, IRevisableEntity
{
  public int Id { get; set; }
  public bool IsLocked { get; set; }
  public bool IsHidden { get; set; }
  public uint RowVersion { get; set; }
  public DateTime CreatedAt { get; set; }
  public int? CreatedById { get; set; }
  public User? CreatedBy { get; set; }
  public string? SourceKey { get; set; }
  public string? SourceUrl { get; set; }
  public string? SourceRevision { get; set; }
  public ICollection<TutorialRevision> Revisions { get; set; } = [];
  public ICollection<TutorialLike> Likes { get; set; } = [];
  public ICollection<TutorialComment> Comments { get; set; } = [];
}

public class TutorialTag
{
  public int Id { get; set; }
  public string Name { get; set; } = string.Empty;
  public bool IsGroupOnly { get; set; }
  public int? ParentId { get; set; }
  public TutorialTag? Parent { get; set; }
  public ICollection<TutorialTag> Children { get; set; } = [];
}

public class TutorialLike
{
  public int TutorialId { get; set; }
  public Tutorial Tutorial { get; set; } = null!;
  public int UserId { get; set; }
  public User User { get; set; } = null!;
  public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class TutorialImportRecord
{
  public string SourceKey { get; set; } = string.Empty;
  public int? TutorialId { get; set; }
  public Tutorial? Tutorial { get; set; }
}
