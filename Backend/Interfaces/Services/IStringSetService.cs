using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IStringSetService
{
  Task<PagedList<StringSetDto>> GetAllAsync(StringSetSearchParams parameters);
  Task<ServiceResult<StringSetDto>> GetByIdAsync(int id);
  Task<ServiceResult<object>> DeleteAsync(int id);
  Task<ServiceResult<StringSetRevisionSnapshotDto>> CreateRevisionAsync(int? id, StringSetCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<StringSetRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, StringSetCreateRevisionDto input, RevisionActor actor);
  Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId);
  Task<ServiceResult<StringSetRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor);
  Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor);
}
