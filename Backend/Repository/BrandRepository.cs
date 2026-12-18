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
        HasGuitars = g.Guitars.Any(),
        Country = g.Country == null ? null : new CountryExcerptDto
        {
          Id = g.Country.Id,
          Name = g.Country.Name
        },
      })
      .SingleOrDefaultAsync();
  }

  public Task<List<RelationshipOptionDto>> LookupAsync(EntityDirectoryParams parameters)
    => RelationshipLookup.ReadAsync(context.Brands.Select(e => new RelationshipOptionDto { Id = e.Id, Name = e.Name }),
      parameters.Name, parameters.Id);

  public Task<PagedList<BrandDto>> GetAllAsync(BrandSearchParams parameters)
    => FilterTreeQuery.PageAsync(context, parameters,
      string.IsNullOrWhiteSpace(parameters.Name) ? null : parameters.Name.ToLower(), query => query.Select(g => new BrandDto
      {
        Id = g.Id,
        Name = g.Name,
        Description = g.Description,
        HasGuitars = g.Guitars.Any(),
        Country = g.Country == null ? null : new CountryExcerptDto
        {
          Id = g.Country.Id,
          Name = g.Country.Name
        },
      }));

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

  public Task<BrandRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null)
    => context.BrandRevisions
      .Where(r => r.Id == revisionId)
      .VisibleTo(userId)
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
        HasGuitars = r.Brand != null && r.Brand.Guitars.Any(),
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
