using Backend.Common;
using Backend.DTOs;
using Backend.DTOs.Interfaces;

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

    return ServiceResult<RevisionDiffDto>.Success(200, first.CreatedAt <= second.CreatedAt
      ? calculate(entityId, first, second) : calculate(entityId, second, first));
  }
}
