using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Enums;

namespace Backend.Interfaces.Repository;

public interface IRevisionMetadataRepository
{
  Task<List<DateTime>> GetRecentPublicationTimesAsync(int userId, DateTime since, int limit);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetUserRevisionMetadatasAsync(
    UserRevisionParams parameters, int userId, List<RevisionStatus> statuses, RevisionActor actor, bool includeDrafts = true);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(
    RevisionParams parameters, int userId, RevisionActor actor);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetDraftsAsync(RevisionParams parameters, int userId, RevisionActor actor);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetRecentChangesAsync(RevisionParams parameters, RevisionActor actor);
}
