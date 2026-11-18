using System.ComponentModel.DataAnnotations;

namespace Backend.Common.Params;

public class PendingRevisionParams : PaginationParams
{
  [MaxLength(100)]
  public string? EntityType { get; set; }

  [MaxLength(100)]
  public string? Name { get; set; }
}
