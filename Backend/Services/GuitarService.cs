using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class GuitarService(
  IGuitarRepository repository,
  DataContext context,
  IRevisionService revisions,
  IRevisionContent<Guitar, GuitarRevision, GuitarCreateRevisionDto> content,
  ILogger<GuitarService> logger
) : IGuitarService
{
  public Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters)
    => repository.GetAllAsync(parameters);

  public Task<List<RelationshipOptionDto>> LookupAsync(CatalogLookupParams parameters, int? userId = null)
    => repository.LookupAsync(parameters, userId);

  public Task<GuitarSpecificationOptionsDto> GetSpecificationOptionsAsync()
    => repository.GetSpecificationOptionsAsync();

  public async Task<ServiceResult<GuitarDto>> GetByIdAsync(int id)
  {
    var entity = await repository.GetByIdAsync(id);
    return entity == null
      ? ServiceResult<GuitarDto>.Failure(404, $"Guitar with ID {id} not found")
      : ServiceResult<GuitarDto>.Success(200, entity);
  }

  public Task<ServiceResult<object>> DeleteAsync(int id)
    => CatalogDeletion.DeleteAsync(context, logger, "Guitar", id, repository.DeleteAsync);

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId));

  public async Task<ServiceResult<GuitarDto>> ApproveCreateRevisionAsync(int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, null, revisionId, rowVersion, actor))
      .LoadAsync(repository.GetByIdAsync);

  public async Task<ServiceResult<GuitarDto>> ApproveUpdateRevisionAsync(int entityId, int revisionId, uint rowVersion, RevisionActor actor)
    => await (await revisions.ApproveAsync(content, entityId, revisionId, rowVersion, actor))
      .LoadAsync(repository.GetByIdAsync);

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId, RevisionActor actor)
  {
    var entity = await repository.GetByIdAsync(entityId);
    if (entity == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Guitar ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId, actor);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(entity.Name, page));
  }

  public Task<PagedList<RevisionMetadataExcerptDto>> GetNewRevisionExcerptsAsync(RevisionParams parameters, RevisionActor actor)
    => revisions.GetRevisionExcerptsAsync(content, parameters, null, actor);

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.IsModerator, actor.UserId);
    if (snapshot?.Status == "Pending" && snapshot.CreatedById == actor.UserId)
      snapshot.CanApproveOwnRevision = await revisions.CanApproveOwnRevisionAsync(content, revisionId, actor);
    return snapshot == null
      ? ServiceResult<GuitarRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<GuitarRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.IsModerator, actor.UserId),
      snapshot => snapshot.GuitarId,
      CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, GuitarRevisionSnapshotDto oldRevision, GuitarRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (!oldRevision.Dependencies.Select(d => (d.Field, d.RevisionId)).SequenceEqual(newRevision.Dependencies.Select(d => (d.Field, d.RevisionId))))
      diff.Changes["dependencies"] = new Change { Old = oldRevision.Dependencies, New = newRevision.Dependencies };
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    if (oldRevision.Brand?.Id != newRevision.Brand?.Id)
      diff.Changes["brand"] = new Change { Old = oldRevision.Brand, New = newRevision.Brand };
    if (oldRevision.Country?.Id != newRevision.Country?.Id)
      diff.Changes["country"] = new Change { Old = oldRevision.Country, New = newRevision.Country };
    if (oldRevision.Luthier?.Id != newRevision.Luthier?.Id)
      diff.Changes["luthier"] = new Change { Old = oldRevision.Luthier, New = newRevision.Luthier };
    if (oldRevision.GuitarType?.Id != newRevision.GuitarType?.Id)
      diff.Changes["guitarType"] = new Change { Old = oldRevision.GuitarType, New = newRevision.GuitarType };
    if (oldRevision.GuitarBodyShape?.Id != newRevision.GuitarBodyShape?.Id)
      diff.Changes["guitarBodyShape"] = new Change { Old = oldRevision.GuitarBodyShape, New = newRevision.GuitarBodyShape };
    if (oldRevision.GuitarBracingType?.Id != newRevision.GuitarBracingType?.Id)
      diff.Changes["guitarBracingType"] = new Change { Old = oldRevision.GuitarBracingType, New = newRevision.GuitarBracingType };
    if (oldRevision.NumberOfStrings != newRevision.NumberOfStrings)
      diff.Changes["numberOfStrings"] = new Change { Old = oldRevision.NumberOfStrings, New = newRevision.NumberOfStrings };
    if (oldRevision.NumberOfFrets != newRevision.NumberOfFrets)
      diff.Changes["numberOfFrets"] = new Change { Old = oldRevision.NumberOfFrets, New = newRevision.NumberOfFrets };
    if (oldRevision.ScaleLength != newRevision.ScaleLength)
      diff.Changes["scaleLength"] = new Change { Old = oldRevision.ScaleLength, New = newRevision.ScaleLength };
    if (oldRevision.IsLeftHanded != newRevision.IsLeftHanded)
      diff.Changes["isLeftHanded"] = new Change { Old = oldRevision.IsLeftHanded, New = newRevision.IsLeftHanded };
    if (oldRevision.WeightGrams != newRevision.WeightGrams)
      diff.Changes["weightGrams"] = new Change { Old = oldRevision.WeightGrams, New = newRevision.WeightGrams };
    MaterialChange("fingerboardMaterial", oldRevision.FingerboardMaterial, newRevision.FingerboardMaterial);
    MaterialChange("fingerboardMaterialConstruction", oldRevision.FingerboardMaterialConstruction, newRevision.FingerboardMaterialConstruction);
    MaterialChange("fingerboardMaterialGrade", oldRevision.FingerboardMaterialGrade, newRevision.FingerboardMaterialGrade);
    MaterialChange("neckMaterial", oldRevision.NeckMaterial, newRevision.NeckMaterial);
    MaterialChange("neckMaterialConstruction", oldRevision.NeckMaterialConstruction, newRevision.NeckMaterialConstruction);
    MaterialChange("neckMaterialGrade", oldRevision.NeckMaterialGrade, newRevision.NeckMaterialGrade);
    MaterialChange("topMaterial", oldRevision.TopMaterial, newRevision.TopMaterial);
    MaterialChange("topMaterialConstruction", oldRevision.TopMaterialConstruction, newRevision.TopMaterialConstruction);
    MaterialChange("topMaterialGrade", oldRevision.TopMaterialGrade, newRevision.TopMaterialGrade);
    MaterialChange("backMaterial", oldRevision.BackMaterial, newRevision.BackMaterial);
    MaterialChange("backMaterialConstruction", oldRevision.BackMaterialConstruction, newRevision.BackMaterialConstruction);
    MaterialChange("backMaterialGrade", oldRevision.BackMaterialGrade, newRevision.BackMaterialGrade);
    MaterialChange("sidesMaterial", oldRevision.SidesMaterial, newRevision.SidesMaterial);
    MaterialChange("sidesMaterialConstruction", oldRevision.SidesMaterialConstruction, newRevision.SidesMaterialConstruction);
    MaterialChange("sidesMaterialGrade", oldRevision.SidesMaterialGrade, newRevision.SidesMaterialGrade);
    MaterialChange("bridgeMaterial", oldRevision.BridgeMaterial, newRevision.BridgeMaterial);
    MaterialChange("bridgeMaterialConstruction", oldRevision.BridgeMaterialConstruction, newRevision.BridgeMaterialConstruction);
    MaterialChange("bridgeMaterialGrade", oldRevision.BridgeMaterialGrade, newRevision.BridgeMaterialGrade);
    MaterialChange("bindingMaterial", oldRevision.BindingMaterial, newRevision.BindingMaterial);
    MaterialChange("saddleMaterial", oldRevision.SaddleMaterial, newRevision.SaddleMaterial);
    MaterialChange("nutMaterial", oldRevision.NutMaterial, newRevision.NutMaterial);
    MaterialChange("bridgePinMaterial", oldRevision.BridgePinMaterial, newRevision.BridgePinMaterial);
    return diff;

    void MaterialChange(string field, CatalogExcerptDto? oldValue, CatalogExcerptDto? newValue)
    {
      if (oldValue?.Id != newValue?.Id)
        diff.Changes[field] = new Change { Old = oldValue, New = newValue };
    }
  }
}
