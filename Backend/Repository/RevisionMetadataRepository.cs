using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class RevisionMetadataRepository(
  DataContext context,
  IEnumerable<IRevisionIdentitySource> identitySources
) : IRevisionMetadataRepository
{
  private IQueryable<RevisionMetadataWithEntityIdentifierDto> Project(IQueryable<RevisionMetadata> metadata)
  {
    var identities = identitySources.Select(source => source.Identities)
      .Aggregate((left, right) => left.Concat(right));

    return from revision in metadata
           join identity in identities on revision.Id equals identity.RevisionId into matches
           from identity in matches.DefaultIfEmpty()
           select new RevisionMetadataWithEntityIdentifierDto
           {
             Id = revision.Id,
             Status = revision.Status.ToString(),
             ParentRevisionId = revision.ParentRevisionId,
             RowVersion = revision.RowVersion,
             Version = revision.Version,
             Comment = revision.Comment,
             EntityType = identity.EntityType ?? "Unknown",
             EntityName = identity.EntityName ?? "Unknown",
             EntityId = identity.EntityId,
             CreatedAt = revision.CreatedAt,
             CreatedBy = revision.CreatedBy == null ? null : revision.CreatedBy.UserName,
             UpdatedAt = revision.UpdatedAt,
             UpdatedBy = revision.UpdatedBy == null ? null : revision.UpdatedBy.UserName
           };
  }

  public async Task<RevisionMetadataDto?> GetRevisionMetadataAsync(int id, int? draftOwnerId = null)
    => await Project(context.RevisionMetadatas.Where(r => r.Id == id && (r.Status != RevisionStatus.Draft || (draftOwnerId != null && r.CreatedById == draftOwnerId))))
      .Select(r => new RevisionMetadataDto
      {
        Id = r.Id,
        Status = r.Status,
        ParentRevisionId = r.ParentRevisionId,
        RowVersion = r.RowVersion,
        Version = r.Version,
        Comment = r.Comment,
        EntityType = r.EntityType,
        CreatedAt = r.CreatedAt,
        CreatedBy = r.CreatedBy,
        UpdatedAt = r.UpdatedAt,
        UpdatedBy = r.UpdatedBy
      }).SingleOrDefaultAsync();

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetUserRevisionMetadatasAsync(
    UserRevisionParams parameters, int userId, List<RevisionStatus> statuses, bool includeDrafts = true)
  {
    var query = context.RevisionMetadatas.Where(r => r.CreatedById == userId);
    if (!includeDrafts) query = query.Where(r => r.Status != RevisionStatus.Draft);
    if (statuses.Count > 0)
      query = query.Where(r => statuses.Contains(r.Status));
    return PageAsync(query, parameters);
  }

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetPendingRevisionMetadatasAsync(PendingRevisionParams parameters)
  {
    var query = Project(context.RevisionMetadatas.Where(r => r.Status == RevisionStatus.Pending));
    if (!string.IsNullOrWhiteSpace(parameters.EntityType))
    {
      var type = parameters.EntityType.Trim().ToLowerInvariant();
      query = query.Where(r => r.EntityType.ToLower() == type);
    }
    if (!string.IsNullOrWhiteSpace(parameters.Name))
    {
      var name = parameters.Name.Trim().ToLowerInvariant();
      query = query.Where(r => r.EntityName.ToLower().Contains(name));
    }
    return PagedList<RevisionMetadataWithEntityIdentifierDto>.CreateAsync(
      query.OrderByDescending(r => r.Id), parameters.Page, parameters.PageSize);
  }

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(RevisionParams parameters, int userId)
    => PageAsync(context.RevisionMetadatas.Where(r => r.CreatedById == userId && r.Status == RevisionStatus.Committed), parameters);

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetApprovedRevisionMetadatasAsync(RevisionParams parameters, int userId)
    => PageAsync(context.RevisionMetadatas.Where(r => r.UpdatedById == userId && r.Status == RevisionStatus.Committed), parameters);

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetDraftsAsync(RevisionParams parameters, int userId)
    => PageAsync(context.RevisionMetadatas.Where(r => r.CreatedById == userId && r.Status == RevisionStatus.Draft), parameters);

  private Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> PageAsync(IQueryable<RevisionMetadata> query, PaginationParams parameters)
    => PagedList<RevisionMetadataWithEntityIdentifierDto>.CreateAsync(
      Project(query).OrderByDescending(r => r.Id), parameters.Page, parameters.PageSize);
}
