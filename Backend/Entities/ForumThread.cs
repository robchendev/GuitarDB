using Backend.Entities.Abstract;

namespace Backend.Entities;

public class ForumThread : BaseEntity
{
  public const int TitleLimit = 200;

  public string Title { get; set; } = string.Empty;
  public string[] Boards { get; set; } = [];
  public List<ForumPost> Posts { get; set; } = [];
}
