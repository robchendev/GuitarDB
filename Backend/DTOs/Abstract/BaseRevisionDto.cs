using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Backend.DTOs.Abstract;

public abstract class BaseRevisionDto
{
  [Required(AllowEmptyStrings = true, ErrorMessage = "Comment is required.")]
  [MaxLength(300, ErrorMessage = "Comment must be at most 300 characters long.")]
  public required string Comment { get; set; } = string.Empty;

  public uint? RowVersion { get; set; }
  public int? BaseRevisionId { get; set; }

  [JsonIgnore]
  public bool SaveAsDraft { get; set; }

  [JsonIgnore]
  public bool SubmitDraft { get; set; }
}
