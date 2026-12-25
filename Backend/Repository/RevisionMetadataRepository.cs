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

public class RevisionMetadataRepository(DataContext context, IEnumerable<IRevisionIdentitySource> identitySources)
  : IRevisionMetadataRepository
{
  public Task<List<DateTime>> GetRecentPublicationTimesAsync(int userId, DateTime since, int limit)
    => context.RevisionMetadatas
      .Where(r => r.CreatedById == userId && r.Status == RevisionStatus.Committed && r.UpdatedAt > since)
      .OrderByDescending(r => r.UpdatedAt)
      .Select(r => r.UpdatedAt!.Value)
      .Take(limit)
      .ToListAsync();

  private IQueryable<RevisionMetadataWithEntityIdentifierDto> Project(IQueryable<RevisionMetadata> metadata)
  {
    var identities = identitySources.Select(source => source.Identities).Aggregate((left, right) => left.Concat(right));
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
             UpdatedAt = revision.UpdatedAt,
             CreatedBy = revision.CreatedBy == null ? null : revision.CreatedBy.UserName,
             CreatedById = revision.CreatedById,
             UpdatedById = revision.UpdatedById,
             UpdatedBy = revision.UpdatedBy == null ? null : revision.UpdatedBy.UserName
           };
  }

  private Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> PageAsync(
    IQueryable<RevisionMetadata> query, PaginationParams parameters, RevisionActor actor)
    => PagedList<RevisionMetadataWithEntityIdentifierDto>.CreateAsync(
      Project(query).OrderByDescending(r => r.Id),
      parameters.Page, parameters.PageSize).ForViewerAsync(actor);

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetUserRevisionMetadatasAsync(
    UserRevisionParams parameters, int userId, List<RevisionStatus> statuses, RevisionActor actor, bool includeDrafts = true)
  {
    var query = context.RevisionMetadatas.Where(r => r.CreatedById == userId);
    if (!includeDrafts) query = query.Where(r => r.Status == RevisionStatus.Committed);
    if (statuses.Count > 0) query = query.Where(r => statuses.Contains(r.Status));
    return PageAsync(query, parameters, actor);
  }

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(
    RevisionParams parameters, int userId, RevisionActor actor)
    => PageAsync(context.RevisionMetadatas.Where(r => r.CreatedById == userId && r.Status == RevisionStatus.Committed), parameters, actor);

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetDraftsAsync(RevisionParams parameters, int userId, RevisionActor actor)
    => PageAsync(context.RevisionMetadatas.Where(r => r.CreatedById == userId && r.Status == RevisionStatus.Draft), parameters, actor);

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetRecentChangesAsync(RevisionParams parameters, RevisionActor actor)
    => PagedList<RevisionMetadataWithEntityIdentifierDto>.CreateAsync(
      Project(context.RevisionMetadatas.Where(r => r.Status == RevisionStatus.Committed))
      .OrderByDescending(r => r.UpdatedAt ?? r.CreatedAt).ThenByDescending(r => r.Id),
      parameters.Page, parameters.PageSize).ForViewerAsync(actor);
}
