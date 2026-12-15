using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Backend.DTOs;

public sealed class GuitaristLinkRequestInput
{
  [Range(1, int.MaxValue)]
  public int GuitaristId { get; set; }
  [Required, MaxLength(4000)]
  public string Proof { get; set; } = string.Empty;
}

public sealed record GuitaristLinkDto(int GuitaristId, string Name, bool ShowUsername);
public sealed record GuitaristLinkUserDto(int Id, string? Username, int? GuitaristId, string? GuitaristName);
public sealed record GuitaristLinkRequestDto(int Id, int UserId, string? Username, int GuitaristId,
  string GuitaristName, string Proof, DateTime CreatedAt, uint RowVersion);
public sealed record GuitaristLinkReviewInput([property: JsonRequired] bool Approve, [property: JsonRequired] uint RowVersion);
public sealed record GuitaristLinkVisibilityInput(bool ShowUsername);
public sealed class SetGuitaristLinkInput
{
  [Range(1, int.MaxValue)]
  public int GuitaristId { get; set; }
}
