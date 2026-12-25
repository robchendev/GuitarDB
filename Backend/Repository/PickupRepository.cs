using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class PickupRepository(DataContext context) : IPickupRepository
{
  public Task<PickupDto?> GetByIdAsync(int id)
    => context.Pickups.Where(p => p.Id == id).Select(p => new PickupDto
    {
      Id = p.Id,
      Name = p.Name,
      Brand = p.Brand == null ? null : new BrandExcerptDto { Id = p.Brand.Id, Name = p.Brand.Name },
      SensingTechnologies = p.SensingTechnologies,
      MagneticCoilConstruction = p.MagneticCoilConstruction,
      PowerRequirement = p.PowerRequirement,
      Description = p.Description,
      BaseRevisionId = p.Revisions.Where(r => r.RevisionMetadata.Status == RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault()
    }).SingleOrDefaultAsync();

  public Task<PagedList<PickupDto>> GetAllAsync(EntityDirectoryParams parameters)
  {
    var query = context.Pickups.AsQueryable();
    if (parameters.Id is int id)
      query = query.Where(p => p.Id == id);
    query = RelationshipLookup.Apply(query.OrderBy(p => p.Brand!.Name).ThenBy(p => p.Name).ThenBy(p => p.Id),
      parameters.Name, p => p.Name, p => (p.Brand == null ? "" : p.Brand.Name + " ") + p.Name);

    return PagedList<PickupDto>.CreateAsync(query
      .Select(p => new PickupDto
      {
        Id = p.Id,
        Name = p.Name,
        Brand = p.Brand == null ? null : new BrandExcerptDto { Id = p.Brand.Id, Name = p.Brand.Name },
        SensingTechnologies = p.SensingTechnologies,
        MagneticCoilConstruction = p.MagneticCoilConstruction,
        PowerRequirement = p.PowerRequirement,
        Description = p.Description
      }), parameters.Page, parameters.PageSize);
  }

  public Task<bool> ExistsAsync(string name, int? brandId, int? excludeId)
  {
    var normalizedName = name.ToLowerInvariant();
    return context.Pickups.AnyAsync(p => p.Id != excludeId &&
      p.BrandId == brandId &&
      EF.Property<string>(p, "NormalizedName") == normalizedName);
  }

  public async Task<bool> AllExistAsync(IReadOnlyCollection<int> ids)
    => await context.Pickups.CountAsync(p => ids.Contains(p.Id)) == ids.Count;

  public async Task<bool> DeleteAsync(int id)
  {
    var pickup = await context.Pickups.SingleOrDefaultAsync(p => p.Id == id);
    if (pickup == null) return false;
    context.Pickups.Remove(pickup);
    return true;
  }

  public Task<PickupRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null)
    => context.PickupRevisions.Where(r => r.Id == revisionId).VisibleTo(userId)
      .Select(r => new PickupRevisionSnapshotDto
      {
        Id = r.Id,
        Name = r.Name,
        PickupId = r.PickupId,
        Brand = r.Brand == null ? null : new BrandExcerptDto { Id = r.Brand.Id, Name = r.Brand.Name },
        SensingTechnologies = r.SensingTechnologies,
        MagneticCoilConstruction = r.MagneticCoilConstruction,
        PowerRequirement = r.PowerRequirement,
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
