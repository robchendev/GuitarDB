using System.Data;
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
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    var luthier = await context.Luthiers
      .AsNoTracking()
      .AsSplitQuery()
      .Where(l => l.Id == id)
      .Select(l => new LuthierDto
      {
        Id = l.Id,
        BaseRevisionId = l.Revisions.Where(r => r.RevisionMetadata.Status == Enums.RevisionStatus.Committed)
          .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault(),
        Name = l.Name,
        Description = l.Description,
        Websites = l.Websites.OrderBy(w => w.Position).Select(w => w.Url).ToList(),
        Country = l.Country == null ? null : new CountryExcerptDto
        {
          Id = l.Country.Id,
          Name = l.Country.Name
        }
      })
      .SingleOrDefaultAsync();
    await transaction.CommitAsync();
    return luthier;
  }

  public Task<List<RelationshipOptionDto>> LookupAsync(EntityDirectoryParams parameters)
    => RelationshipLookup.ReadAsync(context.Luthiers, parameters.Name, parameters.Id, e => e.Name);

  public Task<PagedList<LuthierDto>> GetAllAsync(LuthierSearchParams parameters)
    => FilterTreeQuery.PageAsync(context, parameters,
      string.IsNullOrWhiteSpace(parameters.Name) ? null : parameters.Name.ToLower(), query => query.Select(l => new LuthierDto
      {
        Id = l.Id,
        Name = l.Name,
        Description = l.Description,
        Country = l.Country == null ? null : new CountryExcerptDto
        {
          Id = l.Country.Id,
          Name = l.Country.Name
        },
      }));

  public async Task<bool> DeleteAsync(int id)
  {
    var luthier = await context.Luthiers.AsSplitQuery().SingleOrDefaultAsync(l => l.Id == id);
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

  public async Task<LuthierRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null)
  {
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    var snapshot = await context.LuthierRevisions
      .AsNoTracking()
      .AsSplitQuery()
      .Where(r => r.Id == revisionId)
      .VisibleTo(userId)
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
        Websites = r.Websites.OrderBy(w => w.Position).Select(w => w.Url).ToList(),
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
    await transaction.CommitAsync();
    return snapshot;
  }
}
