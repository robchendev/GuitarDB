namespace Backend.Entities;

public class TutorialPrerequisite
{
  public int PrerequisiteId { get; set; }
  public Tutorial Prerequisite { get; set; } = null!;
}
