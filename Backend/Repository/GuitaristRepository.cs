using System.Data;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class GuitaristRepository(DataContext context) : IGuitaristRepository
{
  public async Task<GuitaristDto?> GetByIdAsync(int id)
  {
    // Keep the profile, base revision and relationships on the same snapshot.
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    var guitarist = await Project(context.Guitarists.Where(g => g.Id == id), true).SingleOrDefaultAsync();
    await transaction.CommitAsync();
    return guitarist;
  }

  public Task<PagedList<GuitaristSummaryDto>> GetAllAsync(GuitaristSearchParams parameters)
    => FilterTreeQuery.PageAsync(context, parameters,
      string.IsNullOrWhiteSpace(parameters.Name) ? null : parameters.Name.Trim().ToLowerInvariant(), query => query.Select(g => new GuitaristSummaryDto
      {
        Id = g.Id,
        Name = g.Name,
        Description = g.Description,
        Country = g.Country == null ? null : new CountryExcerptDto { Id = g.Country.Id, Name = g.Country.Name }
      }));

  private static IQueryable<GuitaristDto> Project(IQueryable<Entities.Guitarist> query, bool includeBase = false)
    => query.AsNoTracking().AsSplitQuery().Select(g => new GuitaristDto
    {
      Id = g.Id,
      BaseRevisionId = includeBase ? g.Revisions.Where(r => r.RevisionMetadata.Status == RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault() : null,
      Name = g.Name,
      Description = g.Description,
      Gender = g.Gender,
      Websites = g.Websites.OrderBy(l => l.Position).Select(l => l.Url).ToList(),
      Platforms = g.Platforms.OrderBy(l => l.Position).Select(l => new GuitaristPlatformDto { Platform = l.Platform, Url = l.Url }).ToList(),
      Country = g.Country == null ? null : new CountryExcerptDto { Id = g.Country.Id, Name = g.Country.Name },
      Guitars = g.Guitars.OrderBy(l => l.GuitarId).Select(l => new GuitaristGuitarDto
      {
        Id = l.GuitarId,
        Name = l.Guitar.Name,
        IsPrimary = l.IsPrimary,
        StartDate = l.StartDate,
        EndDate = l.EndDate,
        Brand = l.Guitar.Brand == null ? null : l.Guitar.Brand.Name
      }).ToList(),
      Brands = g.Brands.OrderBy(l => l.BrandId).Select(l => new GuitaristRelationshipDto
      {
        Id = l.BrandId,
        Name = l.Brand.Name,
        StartDate = l.StartDate,
        EndDate = l.EndDate
      }).ToList(),
      Luthiers = g.Luthiers.OrderBy(l => l.LuthierId).Select(l => new GuitaristRelationshipDto
      {
        Id = l.LuthierId,
        Name = l.Luthier.Name,
        StartDate = l.StartDate,
        EndDate = l.EndDate
      }).ToList()
    });

  public async Task<bool> DeleteAsync(int id)
  {
    var entity = await context.Guitarists.AsSplitQuery().SingleOrDefaultAsync(g => g.Id == id);
    if (entity == null) return false;
    context.Guitarists.Remove(entity);
    return true;
  }

  public async Task<GuitaristRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null)
  {
    // Keep the content and its approval token consistent across the collection reads.
    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    var snapshot = await context.GuitaristRevisions.AsNoTracking().AsSplitQuery()
      .Where(r => r.Id == revisionId).VisibleTo(userIsModerator, userId)
      .Select(r => new GuitaristRevisionSnapshotDto
      {
        Id = r.Id,
        GuitaristId = r.GuitaristId,
        PendingGuitars = r.PendingGuitars.OrderBy(l => l.RevisionId).Select(l => new RevisionDependencyDto
        {
          Field = "guitars",
          EntityType = "Guitar",
          RevisionId = l.RevisionId,
          EntityId = l.Revision.GuitarId,
          Name = l.Revision.Name,
          Status = l.Revision.RevisionMetadata.Status.ToString(),
          IsPrimary = l.IsPrimary,
          StartDate = l.StartDate,
          EndDate = l.EndDate
        }).ToList(),
        PendingBrands = r.PendingBrands.OrderBy(l => l.RevisionId).Select(l => new RevisionDependencyDto
        {
          Field = "brands",
          EntityType = "Brand",
          RevisionId = l.RevisionId,
          EntityId = l.Revision.BrandId,
          Name = l.Revision.Name,
          Status = l.Revision.RevisionMetadata.Status.ToString(),
          StartDate = l.StartDate,
          EndDate = l.EndDate
        }).ToList(),
        PendingLuthiers = r.PendingLuthiers.OrderBy(l => l.RevisionId).Select(l => new RevisionDependencyDto
        {
          Field = "luthiers",
          EntityType = "Luthier",
          RevisionId = l.RevisionId,
          EntityId = l.Revision.LuthierId,
          Name = l.Revision.Name,
          Status = l.Revision.RevisionMetadata.Status.ToString(),
          StartDate = l.StartDate,
          EndDate = l.EndDate
        }).ToList(),
        Name = r.Name,
        Description = r.Description,
        Gender = r.Gender,
        Websites = r.Websites.OrderBy(l => l.Position).Select(l => l.Url).ToList(),
        Platforms = r.Platforms.OrderBy(l => l.Position).Select(l => new GuitaristPlatformDto { Platform = l.Platform, Url = l.Url }).ToList(),
        Country = r.Country == null ? null : new CountryExcerptDto { Id = r.Country.Id, Name = r.Country.Name },
        Guitars = r.Guitars.OrderBy(l => l.GuitarId).Select(l => new GuitaristGuitarDto
        {
          Id = l.GuitarId,
          Name = l.Guitar.Name,
          IsPrimary = l.IsPrimary,
          StartDate = l.StartDate,
          EndDate = l.EndDate,
          Brand = l.Guitar.Brand == null ? null : l.Guitar.Brand.Name
        }).ToList(),
        Brands = r.Brands.OrderBy(l => l.BrandId).Select(l => new GuitaristRelationshipDto
        {
          Id = l.BrandId,
          Name = l.Brand.Name,
          StartDate = l.StartDate,
          EndDate = l.EndDate
        }).ToList(),
        Luthiers = r.Luthiers.OrderBy(l => l.LuthierId).Select(l => new GuitaristRelationshipDto
        {
          Id = l.LuthierId,
          Name = l.Luthier.Name,
          StartDate = l.StartDate,
          EndDate = l.EndDate
        }).ToList(),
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
    await transaction.CommitAsync();
    return snapshot;
  }

  public Task<PagedList<GuitaristDuplicateCandidateDto>> GetDuplicateCandidatesAsync(
    string name, int revisionId, EntityDirectoryParams parameters)
  {
    var normalized = name.Trim().ToLowerInvariant();
    var existing = context.Guitarists.Where(g => EF.Property<string>(g, "NormalizedName") == normalized)
      .Select(g => new GuitaristDuplicateCandidateDto
      {
        GuitaristId = g.Id,
        RevisionId = null,
        Name = g.Name,
        Description = g.Description
      });
    var pending = context.GuitaristRevisions.Where(r => r.Id != revisionId && r.GuitaristId == null
      && r.RevisionMetadata.Status == RevisionStatus.Pending && EF.Property<string>(r, "NormalizedName") == normalized)
      .Select(r => new GuitaristDuplicateCandidateDto
      {
        GuitaristId = null,
        RevisionId = r.Id,
        Name = r.Name,
        Description = r.Description
      });
    return PagedList<GuitaristDuplicateCandidateDto>.CreateAsync(
      existing.Concat(pending).OrderBy(c => c.GuitaristId == null).ThenBy(c => c.GuitaristId).ThenBy(c => c.RevisionId),
      parameters.Page, parameters.PageSize);
  }
}
