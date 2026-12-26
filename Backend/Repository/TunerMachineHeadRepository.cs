using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class TunerMachineHeadRepository(DataContext context) : ITunerMachineHeadRepository
{
  private static IQueryable<TunerMachineHeadDto> Project(IQueryable<TunerMachineHead> query, bool includeBase)
    => query.Select(t => new TunerMachineHeadDto
    {
      Id = t.Id,
      Name = t.Name,
      Brand = t.Brand == null ? null : new BrandExcerptDto { Id = t.Brand.Id, Name = t.Brand.Name },
      Description = t.Description,
      BaseRevisionId = includeBase ? t.Revisions.Where(r => r.RevisionMetadata.Status == RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault() : null
    });

  public Task<TunerMachineHeadDto?> GetByIdAsync(int id)
    => Project(context.TunerMachineHeads.Where(t => t.Id == id), true).SingleOrDefaultAsync();

  public Task<PagedList<TunerMachineHeadDto>> GetAllAsync(TunerMachineHeadSearchParams parameters)
  {
    var query = FilterTreeQuery.ApplyScalarFilters(context, parameters, null);
    query = RelationshipLookup.Apply(query.OrderBy(t => t.Brand!.Name).ThenBy(t => t.Name).ThenBy(t => t.Id),
      parameters.Name, t => t.Name, t => (t.Brand == null ? "" : t.Brand.Name + " ") + t.Name);
    return PagedList<TunerMachineHeadDto>.CreateAsync(Project(query, false), parameters.Page, parameters.PageSize);
  }

  public Task<bool> ExistsAsync(string name, int? brandId, int? excludeId)
  {
    var normalizedName = name.ToLowerInvariant();
    return context.TunerMachineHeads.AnyAsync(t => t.Id != excludeId && t.BrandId == brandId
      && EF.Property<string>(t, "NormalizedName") == normalizedName);
  }

  public async Task<bool> DeleteAsync(int id)
  {
    var tuner = await context.TunerMachineHeads.SingleOrDefaultAsync(t => t.Id == id);
    if (tuner == null) return false;
    context.TunerMachineHeads.Remove(tuner);
    return true;
  }

  public Task<TunerMachineHeadRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null)
    => context.TunerMachineHeadRevisions.Where(r => r.Id == revisionId).VisibleTo(userId)
      .Select(r => new TunerMachineHeadRevisionSnapshotDto
      {
        Id = r.Id,
        Name = r.Name,
        TunerMachineHeadId = r.TunerMachineHeadId,
        Brand = r.Brand == null ? null : new BrandExcerptDto { Id = r.Brand.Id, Name = r.Brand.Name },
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
