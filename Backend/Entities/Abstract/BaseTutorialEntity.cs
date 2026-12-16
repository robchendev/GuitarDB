namespace Backend.Entities.Abstract;

public abstract class BaseTutorialEntity
{
  public string Name { get; set; } = string.Empty;
  public string Body { get; set; } = string.Empty;
  public ICollection<TutorialTag> Tags { get; set; } = [];
}
