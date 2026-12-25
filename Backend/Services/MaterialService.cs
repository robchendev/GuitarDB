using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Repository;
using Npgsql;

namespace Backend.Services;

public class MaterialService(
  MaterialRepository repository,
  IRevisionService revisions,
  IRevisionContent<Material, MaterialRevision, MaterialCreateRevisionDto> content,
  ILogger<MaterialService> logger)
{
  public Task<PagedList<MaterialDto>> GetAllAsync(EntityDirectoryParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<MaterialDto>> GetByIdAsync(int id)
    => await repository.GetByIdAsync(id) is { } material
      ? ServiceResult<MaterialDto>.Success(200, material)
      : ServiceResult<MaterialDto>.Failure(404, "Material not found.");

  public async Task<ServiceResult<int>> DeleteAsync(int id)
  {
    if (id <= 0)
      return ServiceResult<int>.Failure(400, "Choose an existing material ID.");
    try
    {
      return await repository.DeleteAsync(id)
        ? ServiceResult<int>.Success(204, id)
        : ServiceResult<int>.Failure(404, "Material not found.");
    }
    catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.ForeignKeyViolation)
    {
      logger.LogWarning(ex, "Referenced material {MaterialId} cannot be deleted.", id);
      return ServiceResult<int>.Failure(409, "This material is referenced by a guitar or revision and cannot be deleted.");
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Material {MaterialId} changed during deletion.", id);
      return ServiceResult<int>.Failure(409, "The material changed. Refresh before trying again.");
    }
  }

  public async Task<ServiceResult<MaterialRevisionSnapshotDto>> CreateRevisionAsync(int? id, MaterialCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<MaterialRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, MaterialCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionHistoryAsync(int id, RevisionParams parameters)
  {
    if (await repository.GetNameAsync(id) is not { } name)
      return ServiceResult<RevisionHistory>.Failure(400, $"Material ID '{id}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, id);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(name, page));
  }

  public async Task<ServiceResult<MaterialRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
    => await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor) is { } snapshot
      ? ServiceResult<MaterialRevisionSnapshotDto>.Success(200, snapshot)
      : ServiceResult<MaterialRevisionSnapshotDto>.Failure(404, "Revision not found or user has no access.");

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int id, int revisionId1, int revisionId2, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(revisionId1, revisionId2, id, content.EntityType,
      revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor),
      snapshot => snapshot.MaterialId, CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int id, MaterialRevisionSnapshotDto previous, MaterialRevisionSnapshotDto next)
  {
    var diff = RevisionDiffDto.FromSnapshots(id, previous, next);
    if (previous.Name != next.Name)
      diff.Changes["name"] = new Change { Old = previous.Name, New = next.Name };
    if (previous.Description != next.Description)
      diff.Changes["description"] = new Change { Old = previous.Description, New = next.Description };
    return diff;
  }
}
