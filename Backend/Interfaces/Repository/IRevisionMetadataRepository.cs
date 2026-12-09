using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Enums;

namespace Backend.Interfaces.Repository;

public interface IRevisionMetadataRepository
{
  Task<RevisionMetadataDto?> GetRevisionMetadataAsync(int id, int? draftOwnerId = null);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetUserRevisionMetadatasAsync(
    UserRevisionParams parameters, int userId, List<RevisionStatus> statuses, bool includeDrafts = true);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetDraftsAsync(RevisionParams parameters, int userId);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetPendingRevisionMetadatasAsync(PendingRevisionParams parameters);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetApprovedRevisionMetadatasAsync(RevisionParams parameters, int userId);
  Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(RevisionParams parameters, int userId);
}
