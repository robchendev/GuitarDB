namespace Backend.DTOs.Interfaces;

public interface IRevisionMetadataDto
{
  string Status { get; set; }
  int? CreatedById { get; set; }
  string? UpdatedBy { get; set; }
  int? UpdatedById { get; set; }
  bool IsModerated { get; set; }
}
