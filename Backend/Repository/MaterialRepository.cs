using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class MaterialRepository(DataContext context)
{
  public Task<PagedList<MaterialDto>> GetAllAsync(EntityDirectoryParams parameters)
  {
    var query = context.Materials.AsQueryable();
    if (parameters.Id is int id)
      query = query.Where(m => m.Id == id);
    if (parameters.Name?.Trim() is { Length: > 0 } name)
    {
      var escaped = name.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");
      query = query.Where(m => EF.Functions.ILike(m.Name, $"%{escaped}%", "\\"));
    }

    return PagedList<MaterialDto>.CreateAsync(query.OrderBy(m => m.Name).ThenBy(m => m.Id)
      .Select(m => new MaterialDto { Id = m.Id, Name = m.Name, Description = m.Description }),
      parameters.Page, parameters.PageSize);
  }

  public Task<MaterialDto?> GetByIdAsync(int id)
    => context.Materials.Where(m => m.Id == id).Select(m => new MaterialDto
    {
      Id = m.Id,
      Name = m.Name,
      Description = m.Description,
      BaseRevisionId = m.Revisions.Where(r => r.RevisionMetadata.Status == RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault()
    }).SingleOrDefaultAsync();

  public Task<string?> GetNameAsync(int id)
    => context.Materials.Where(m => m.Id == id).Select(m => m.Name).SingleOrDefaultAsync();

  public async Task<bool> NameExistsAsync(string name, int? excludingId)
  {
    var names = await context.Materials.Where(m => m.Id != excludingId).Select(m => m.Name).ToListAsync();
    return names.Any(existing => string.Equals(existing.Trim(), name, StringComparison.OrdinalIgnoreCase));
  }

  public async Task<bool> DeleteAsync(int id)
    => await context.Materials.Where(m => m.Id == id).ExecuteDeleteAsync() > 0;

  public Task<MaterialRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId)
    => context.MaterialRevisions.Where(r => r.Id == revisionId).VisibleTo(userId)
      .Select(r => new MaterialRevisionSnapshotDto
      {
        Id = r.Id,
        MaterialId = r.MaterialId,
        Name = r.Name,
        Description = r.Description,
        Version = r.RevisionMetadata.Version,
        ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
        RowVersion = r.RevisionMetadata.RowVersion,
        Status = r.RevisionMetadata.Status.ToString(),
        Comment = r.RevisionMetadata.Comment,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();
}
