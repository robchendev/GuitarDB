using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class StringSetRepository(DataContext context) : IStringSetRepository
{
  private static IQueryable<StringSetDto> Project(IQueryable<StringSet> query, bool includeBase)
    => query.Select(s => new StringSetDto
    {
      Id = s.Id,
      Name = s.Name,
      Brand = s.Brand == null ? null : new BrandExcerptDto { Id = s.Brand.Id, Name = s.Brand.Name },
      WrapMaterial = s.WrapMaterial,
      Gauge = s.Gauge,
      Description = s.Description,
      BaseRevisionId = includeBase ? s.Revisions.Where(r => r.RevisionMetadata.Status == RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault() : null
    });

  public Task<StringSetDto?> GetByIdAsync(int id)
    => Project(context.StringSets.Where(s => s.Id == id), true).SingleOrDefaultAsync();

  public Task<PagedList<StringSetDto>> GetAllAsync(EntityDirectoryParams parameters)
  {
    var query = context.StringSets.AsQueryable();
    if (parameters.Id is int id)
      query = query.Where(s => s.Id == id);
    if (!string.IsNullOrWhiteSpace(parameters.Name))
    {
      var term = parameters.Name.Trim().ToLowerInvariant();
      query = query.Where(s => ((s.Brand == null ? "" : s.Brand.Name + " ") + s.Name + " "
        + s.WrapMaterial + " " + s.Gauge).ToLower().Contains(term));
    }

    return PagedList<StringSetDto>.CreateAsync(
      Project(query.OrderBy(s => s.Brand!.Name).ThenBy(s => s.Name).ThenBy(s => s.Id), false),
      parameters.Page, parameters.PageSize);
  }

  public Task<bool> ExistsAsync(string name, int? brandId, int? excludeId)
  {
    var normalizedName = name.ToLowerInvariant();
    return context.StringSets.AnyAsync(s => s.Id != excludeId && s.BrandId == brandId
      && EF.Property<string>(s, "NormalizedName") == normalizedName);
  }

  public async Task<bool> DeleteAsync(int id)
  {
    var stringSet = await context.StringSets.SingleOrDefaultAsync(s => s.Id == id);
    if (stringSet == null) return false;
    context.StringSets.Remove(stringSet);
    return true;
  }

  public Task<StringSetRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null)
    => context.StringSetRevisions.Where(r => r.Id == revisionId).VisibleTo(userId)
      .Select(r => new StringSetRevisionSnapshotDto
      {
        Id = r.Id,
        Name = r.Name,
        StringSetId = r.StringSetId,
        Brand = r.Brand == null ? null : new BrandExcerptDto { Id = r.Brand.Id, Name = r.Brand.Name },
        WrapMaterial = r.WrapMaterial,
        Gauge = r.Gauge,
        Description = r.Description,
        Comment = r.RevisionMetadata.Comment,
        Status = r.RevisionMetadata.Status.ToString(),
        Version = r.RevisionMetadata.Version,
        ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
        RowVersion = r.RevisionMetadata.RowVersion,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();
}
