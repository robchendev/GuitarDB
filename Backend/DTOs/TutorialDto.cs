using System.ComponentModel.DataAnnotations;
using Backend.Common;
using Backend.DTOs.Abstract;
using Backend.DTOs.Interfaces;

namespace Backend.DTOs;

public record TutorialTagDto(int Id, string Name, int? ParentId, bool IsGroupOnly);
public record TutorialLinkDto(int Id, string Name);

public class TutorialTagInput
{
  [Required, StringLength(100)]
  [SingleLineText]
  public required string Name { get; set; }
  [Range(1, int.MaxValue)]
  public int? ParentId { get; set; }
  public bool IsGroupOnly { get; set; }
}

public class TutorialCreateRevisionDto : BaseRevisionDto
{
  [Required(AllowEmptyStrings = true), MaxLength(200)]
  public required string Name { get; set; }
  [Required(AllowEmptyStrings = true), MaxLength(TutorialMarkdown.MaxBodyLength)]
  public required string Body { get; set; }
  [Required, MaxLength(100)]
  public List<int> TagIds { get; set; } = [];
  public List<int> PrerequisiteIds { get; set; } = [];
}

public class TutorialDto
{
  public int Id { get; set; }
  public int? BaseRevisionId { get; set; }
  public string Name { get; set; } = string.Empty;
  public byte[] Body { get; set; } = [];
  public List<TutorialTagDto> Tags { get; set; } = [];
  public List<TutorialLinkDto> Prerequisites { get; set; } = [];
  public List<TutorialLinkDto> ContinueLearning { get; set; } = [];
  public DateTime CreatedAt { get; set; }
  public int? CreatedById { get; set; }
  public string? CreatedBy { get; set; }
  public int LikeCount { get; set; }
  public bool IsLiked { get; set; }
  public string? SourceUrl { get; set; }
  public string? SourceRevision { get; set; }
}

public class TutorialRevisionSnapshotDto : IRevisionSnapshotDto
{
  public required int Id { get; set; }
  public int? TutorialId { get; set; }
  public string Name { get; set; } = string.Empty;
  public byte[] Body { get; set; } = [];
  public List<TutorialTagDto> Tags { get; set; } = [];
  public List<TutorialLinkDto> Prerequisites { get; set; } = [];
  public string Comment { get; set; } = string.Empty;
  public string Status { get; set; } = string.Empty;
  public int? Version { get; set; }
  public int? ParentRevisionId { get; set; }
  public uint RowVersion { get; set; }
  public DateTime? CreatedAt { get; set; }
  public DateTime? UpdatedAt { get; set; }
  public string? CreatedBy { get; set; }
  public int? CreatedById { get; set; }
  public string? UpdatedBy { get; set; }
  public int? UpdatedById { get; set; }
  public bool IsModerated { get; set; }
}
