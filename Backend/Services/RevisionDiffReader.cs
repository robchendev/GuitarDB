using Backend.Common;
using Backend.DTOs;
using Backend.DTOs.Interfaces;
using Backend.Enums;

namespace Backend.Services;

internal static class RevisionDiffReader
{
  public static async Task<ServiceResult<RevisionDiffDto>> ReadAsync<TSnapshot>(
    int revisionId1, int revisionId2, int entityId, string entityType,
    Func<int, Task<TSnapshot?>> load,
    Func<TSnapshot, int?> getEntityId,
    Func<int, TSnapshot, TSnapshot, RevisionDiffDto> calculate)
    where TSnapshot : class, IRevisionSnapshotDto
  {
    if (revisionId1 == revisionId2)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId1}' cannot be compared with itself");

    var first = await load(revisionId1);
    if (first == null || getEntityId(first) != entityId)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId1}' not found for {entityType} ID '{entityId}' or user has no access.");

    var second = await load(revisionId2);
    if (second == null || getEntityId(second) != entityId)
      return ServiceResult<RevisionDiffDto>.Failure(400, $"Revision ID '{revisionId2}' not found for {entityType} ID '{entityId}' or user has no access.");

    return ServiceResult<RevisionDiffDto>.Success(200, IsBaseRevision(first, second)
      ? calculate(entityId, first, second) : calculate(entityId, second, first));
  }

  private static bool IsBaseRevision(IRevisionSnapshotDto first, IRevisionSnapshotDto second)
  {
    if (second.ParentRevisionId == first.Id)
      return true;
    if (first.ParentRevisionId == second.Id)
      return false;
    if (first.Status == nameof(RevisionStatus.Committed) && second.Status == nameof(RevisionStatus.Committed)
      && first.Version is int firstVersion && second.Version is int secondVersion && firstVersion != secondVersion)
      return firstVersion < secondVersion;

    var dateOrder = Nullable.Compare(first.CreatedAt, second.CreatedAt);
    return dateOrder != 0 ? dateOrder < 0 : first.Id < second.Id;
  }
}
