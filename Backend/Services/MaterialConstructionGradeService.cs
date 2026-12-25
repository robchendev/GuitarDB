using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Repository;

namespace Backend.Services;

public class MaterialConstructionGradeService(
  MaterialConstructionGradeRepository repository,
  IRevisionService revisions,
  IRevisionContent<MaterialConstructionGrade, MaterialConstructionGradeRevision, MaterialConstructionGradeCreateRevisionDto> content)
{
  public Task<PagedList<MaterialConstructionGradeDto>> GetAllAsync(EntityDirectoryParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<MaterialConstructionGradeDto>> GetByIdAsync(int id)
    => await repository.GetByIdAsync(id) is { } material
      ? ServiceResult<MaterialConstructionGradeDto>.Success(200, material)
      : ServiceResult<MaterialConstructionGradeDto>.Failure(404, "Construction / Grade not found.");

  public async Task<ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>> CreateRevisionAsync(int? id, MaterialConstructionGradeCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, MaterialConstructionGradeCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionHistoryAsync(int id, RevisionParams parameters)
  {
    if (await repository.GetNameAsync(id) is not { } name)
      return ServiceResult<RevisionHistory>.Failure(400, $"Construction / Grade ID '{id}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, id);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(name, page));
  }

  public async Task<ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
    => await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor) is { } snapshot
      ? ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>.Success(200, snapshot)
      : ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>.Failure(404, "Revision not found or user has no access.");

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int id, int revisionId1, int revisionId2, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(revisionId1, revisionId2, id, content.EntityType,
      revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor),
      snapshot => snapshot.MaterialConstructionGradeId, CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int id, MaterialConstructionGradeRevisionSnapshotDto previous, MaterialConstructionGradeRevisionSnapshotDto next)
  {
    var diff = RevisionDiffDto.FromSnapshots(id, previous, next);
    if (previous.Name != next.Name)
      diff.Changes["name"] = new Change { Old = previous.Name, New = next.Name };
    if (previous.Description != next.Description)
      diff.Changes["description"] = new Change { Old = previous.Description, New = next.Description };
    return diff;
  }
}
