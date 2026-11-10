namespace Backend.Common;

public sealed class RevisionIdentity
{
  public int RevisionId { get; set; }
  public int? EntityId { get; set; }
  public string EntityType { get; set; } = string.Empty;
  public string EntityName { get; set; } = string.Empty;
}
