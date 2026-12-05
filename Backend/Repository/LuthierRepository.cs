using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class LuthierRepository(DataContext context) : ILuthierRepository
{
  public async Task<LuthierDto?> GetByIdAsync(int id)
  {
    return await context.Luthiers
      .Where(l => l.Id == id)
      .Select(l => new LuthierDto
      {
        Id = l.Id,
        BaseRevisionId = l.Revisions.Where(r => r.RevisionMetadata.Status == Enums.RevisionStatus.Committed)
          .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault(),
        Name = l.Name,
        Description = l.Description,
        Country = l.Country == null ? null : new CountryExcerptDto
        {
          Id = l.Country.Id,
          Name = l.Country.Name
        }
      })
      .SingleOrDefaultAsync();
  }

  private IQueryable<Luthier> Search(LuthierSearchParams luthierParams)
  {
    var query = context.Luthiers.AsQueryable();
    if (luthierParams.Id != null)
      query = query.Where(l => l.Id == luthierParams.Id);
    if (!string.IsNullOrWhiteSpace(luthierParams.Name))
    {
      var normalizedName = luthierParams.Name.ToLower();
      query = query.Where(l => l.Name.ToLower().Contains(normalizedName));
    }

    return query;
  }

  public Task<List<RelationshipOptionDto>> LookupAsync(LuthierSearchParams parameters, int? userId = null)
    => RelationshipLookup.ReadAsync(
      context.Luthiers.Select(l => new RelationshipOptionDto { Id = l.Id, RevisionId = null, Name = l.Name, Brand = null }),
      context.LuthierRevisions.Where(r => userId != null && r.RevisionMetadata.CreatedById == userId
        && r.LuthierId == null && r.RevisionMetadata.ParentRevisionId == null && r.RevisionMetadata.Status == Enums.RevisionStatus.Pending)
        .Select(r => new RelationshipOptionDto { Id = null, RevisionId = r.Id, Name = r.Name, Brand = null }),
      parameters.Name, parameters.Id, parameters.RevisionId);

  public async Task<PagedList<LuthierDto>> GetAllAsync(LuthierSearchParams luthierParams)
  {
    var dtoQuery = Search(luthierParams).Select(l => new LuthierDto
    {
      Id = l.Id,
      Name = l.Name,
      Description = l.Description,
      Country = l.Country == null ? null : new CountryExcerptDto
      {
        Id = l.Country.Id,
        Name = l.Country.Name
      },
    }).OrderByDescending(l => l.Id);
    return await PagedList<LuthierDto>.CreateAsync(dtoQuery, luthierParams.Page, luthierParams.PageSize);
  }

  public async Task<bool> DeleteAsync(int id)
  {
    var luthier = await context.Luthiers.SingleOrDefaultAsync(l => l.Id == id);
    if (luthier == null) return false;
    context.Luthiers.Remove(luthier);
    return true;
  }

  public async Task<bool> ExistsAsync(LuthierExistsParams @params)
  {
    string normalizedName = @params.Name.ToLowerInvariant();
    var query = context.Luthiers.Where(l =>
      EF.Property<string>(l, "NormalizedName") == normalizedName && l.CountryId == @params.CountryId);
    if (@params.ExcludeId.HasValue)
      query = query.Where(l => l.Id != @params.ExcludeId.Value);
    return await query.AnyAsync();
  }

  public Task<bool> ExistsByIdAsync(int id) => context.Luthiers.AnyAsync(l => l.Id == id);

  public Task<LuthierRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null)
    => context.LuthierRevisions
      .Where(r => r.Id == revisionId)
      .VisibleTo(userIsModerator, userId)
      .Select(r => new LuthierRevisionSnapshotDto
      {
        Id = r.Id,
        LuthierId = r.LuthierId,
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
