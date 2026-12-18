namespace Backend.Entities.Abstract;

public abstract class BaseTutorialEntity
{
  public string Name { get; set; } = string.Empty;
  public byte[] Body { get; set; } = [];
  public ICollection<TutorialTag> Tags { get; set; } = [];
}
