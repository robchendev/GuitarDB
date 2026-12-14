using System.Text.Json.Serialization;

namespace Backend.DTOs;

public class RecentChangeDto : RevisionMetadataWithEntityIdentifierDto
{
  [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
  public int? ReviewedById { get; set; }
  [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
  public DateTime? ReviewedAt { get; set; }
}
