using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class BrandRepository(DataContext context) : IBrandRepository
{
  public async Task<BrandDto?> GetByIdAsync(int id)
  {
    return await context.Brands
      .Where(g => g.Id == id)
      .Select(g => new BrandDto
      {
        Id = g.Id,
        BaseRevisionId = g.Revisions.Where(r => r.RevisionMetadata.Status == Enums.RevisionStatus.Committed)
          .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault(),
        Name = g.Name,
        Description = g.Description,
        Country = g.Country == null ? null : new CountryExcerptDto
        {
          Id = g.Country.Id,
          Name = g.Country.Name
        },
      })
      .SingleOrDefaultAsync();
  }

  private IQueryable<Brand> Search(BrandSearchParams brandParams)
  {
    var query = context.Brands.AsQueryable();
    if (brandParams.Id != null)
      query = query.Where(b => b.Id == brandParams.Id);
    if (!string.IsNullOrWhiteSpace(brandParams.Name))
    {
      var normalizedName = brandParams.Name.ToLower();
      query = query.Where(g => g.Name.ToLower().Contains(normalizedName));
    }

    return query.ApplyCatalogFilters(brandParams);
  }

  public Task<List<RelationshipOptionDto>> LookupAsync(CatalogLookupParams parameters, int? userId = null)
    => RelationshipLookup.ReadAsync(
      context.Brands.Select(b => new RelationshipOptionDto { Id = b.Id, RevisionId = null, Name = b.Name }),
      context.BrandRevisions.Where(r => userId != null && r.RevisionMetadata.CreatedById == userId
        && r.BrandId == null && r.RevisionMetadata.ParentRevisionId == null && r.RevisionMetadata.Status == Enums.RevisionStatus.Pending)
        .Select(r => new RelationshipOptionDto { Id = null, RevisionId = r.Id, Name = r.Name }),
      parameters.Name, parameters.Id, parameters.RevisionId);

  public async Task<PagedList<BrandDto>> GetAllAsync(BrandSearchParams brandParams)
  {
    var dtoQuery = Search(brandParams).Select(g => new BrandDto
    {
      Id = g.Id,
      Name = g.Name,
      Description = g.Description,
      Country = g.Country == null ? null : new CountryExcerptDto
      {
        Id = g.Country.Id,
        Name = g.Country.Name
      },
    }).OrderByDescending(g => g.Id);
    return await PagedList<BrandDto>.CreateAsync(dtoQuery, brandParams.Page, brandParams.PageSize);
  }

  public async Task<bool> DeleteAsync(int id)
  {
    var brand = await context.Brands.SingleOrDefaultAsync(g => g.Id == id);
    if (brand == null) return false;
    context.Brands.Remove(brand);
    return true;
  }

  public async Task<bool> ExistsAsync(BrandExistsParams @params)
  {
    string normalizedName = @params.Name.ToLowerInvariant();
    var query = context.Brands.Where(g =>
      EF.Property<string>(g, "NormalizedName") == normalizedName && @params.CountryId == g.CountryId);
    if (@params.ExcludeId.HasValue)
      query = query.Where(g => g.Id != @params.ExcludeId.Value);
    return await query.AnyAsync();
  }

  public Task<bool> ExistsByIdAsync(int id) => context.Brands.AnyAsync(b => b.Id == id);

  public Task<BrandRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null)
    => context.BrandRevisions
      .Where(r => r.Id == revisionId)
      .VisibleTo(userIsModerator, userId)
      .Select(r => new BrandRevisionSnapshotDto
      {
        Id = r.Id,
        BrandId = r.BrandId,
        Version = r.RevisionMetadata.Version,
        ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
        RowVersion = r.RevisionMetadata.RowVersion,
        Status = r.RevisionMetadata.Status.ToString(),
        Name = r.Name,
        Description = r.Description,
        Country = r.Country == null ? null : new CountryExcerptDto
        {
          Id = r.Country.Id,
          Name = r.Country.Name
        },
        Comment = r.RevisionMetadata.Comment,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();
}
