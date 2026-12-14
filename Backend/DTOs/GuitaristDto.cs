using Backend.Common.Interfaces;
using Backend.DTOs.Abstract;

namespace Backend.DTOs;

public class GuitaristDto : BaseGuitaristDto, IHasId
{
  public required int Id { get; set; }
  public int? BaseRevisionId { get; set; }
  [System.Text.Json.Serialization.JsonIgnore(Condition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
  public string? LinkedUsername { get; set; }
}
