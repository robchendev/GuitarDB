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

  public Task<List<GuitarOptionDto>> LookupAsync(EntityDirectoryParams parameters)
    => repository.LookupAsync(parameters);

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
    => EntityDeletion.DeleteAsync(context, logger, "Guitar", id, repository.DeleteAsync);

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateInitialRevisionAsync(GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> CreateRevisionAsync(int id, GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> UpdateRevisionAsync(int revisionId, GuitarCreateRevisionDto input, RevisionActor actor)
    => await (await revisions.EditAsync(content, revisionId, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));

  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int entityId)
  {
    var entity = await repository.GetByIdAsync(entityId);
    if (entity == null)
      return ServiceResult<RevisionHistory>.Failure(400, $"Guitar ID '{entityId}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, entityId);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(entity.Name, page));
  }

  public async Task<ServiceResult<GuitarRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
  {
    var snapshot = await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor);
    return snapshot == null
      ? ServiceResult<GuitarRevisionSnapshotDto>.Failure(404, $"Revision ID '{revisionId}' not found or user has no access")
      : ServiceResult<GuitarRevisionSnapshotDto>.Success(200, snapshot);
  }

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int revisionId1, int revisionId2, int entityId, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(
      revisionId1, revisionId2, entityId, content.EntityType,
      id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor),
      snapshot => snapshot.GuitarId,
      CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int entityId, GuitarRevisionSnapshotDto oldRevision, GuitarRevisionSnapshotDto newRevision)
  {
    var diff = RevisionDiffDto.FromSnapshots(entityId, oldRevision, newRevision);
    if (oldRevision.Name != newRevision.Name)
      diff.Changes["name"] = new Change { Old = oldRevision.Name, New = newRevision.Name };
    if (oldRevision.Description != newRevision.Description)
      diff.Changes["description"] = new Change { Old = oldRevision.Description, New = newRevision.Description };
    if (oldRevision.Brand?.Id != newRevision.Brand?.Id)
      diff.Changes["brand"] = new Change { Old = oldRevision.Brand, New = newRevision.Brand };
    if (oldRevision.StringSet?.Id != newRevision.StringSet?.Id)
      diff.Changes["stringSet"] = new Change { Old = oldRevision.StringSet, New = newRevision.StringSet };
    if (oldRevision.TunerMachineHead?.Id != newRevision.TunerMachineHead?.Id)
      diff.Changes["tunerMachineHead"] = new Change { Old = oldRevision.TunerMachineHead, New = newRevision.TunerMachineHead };
    if (oldRevision.Country?.Id != newRevision.Country?.Id)
      diff.Changes["country"] = new Change { Old = oldRevision.Country, New = newRevision.Country };
    if (oldRevision.Luthier?.Id != newRevision.Luthier?.Id)
      diff.Changes["luthier"] = new Change { Old = oldRevision.Luthier, New = newRevision.Luthier };
    if (oldRevision.GuitarType != newRevision.GuitarType)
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
    if (!oldRevision.Pickups.Select(p => (p.Ordinal, p.Pickup?.Id, p.PickupText, p.Position))
      .SequenceEqual(newRevision.Pickups.Select(p => (p.Ordinal, p.Pickup?.Id, p.PickupText, p.Position))))
      diff.Changes["pickups"] = new Change { Old = oldRevision.Pickups, New = newRevision.Pickups };
    ScalarChange("nutWidthMm", oldRevision.NutWidthMm, newRevision.NutWidthMm);
    ScalarChange("neckJoint", oldRevision.NeckJoint, newRevision.NeckJoint);
    ScalarChange("fingerboardRadiusType", oldRevision.FingerboardRadiusType, newRevision.FingerboardRadiusType);
    ScalarChange("fingerboardRadiusMm", oldRevision.FingerboardRadiusMm, newRevision.FingerboardRadiusMm);
    ScalarChange("fingerboardEndRadiusMm", oldRevision.FingerboardEndRadiusMm, newRevision.FingerboardEndRadiusMm);
    ScalarChange("lockingTuners", oldRevision.LockingTuners, newRevision.LockingTuners);
    ScalarChange("tunerGearRatio", oldRevision.TunerGearRatio, newRevision.TunerGearRatio);
    ScalarChange("hasOnboardPreamp", oldRevision.HasOnboardPreamp, newRevision.HasOnboardPreamp);
    ScalarChange("bodyConstruction", oldRevision.BodyConstruction, newRevision.BodyConstruction);
    ScalarChange("hasVibrato", oldRevision.HasVibrato, newRevision.HasVibrato);
    ScalarChange("bridgeStringLocking", oldRevision.BridgeStringLocking, newRevision.BridgeStringLocking);
    ScalarChange("nutStringLocking", oldRevision.NutStringLocking, newRevision.NutStringLocking);
    ScalarChange("supportsCoilSplitting", oldRevision.SupportsCoilSplitting, newRevision.SupportsCoilSplitting);
    ScalarChange("supportsCoilTapping", oldRevision.SupportsCoilTapping, newRevision.SupportsCoilTapping);
    MaterialChange("bodyMaterial", oldRevision.BodyMaterial, newRevision.BodyMaterial);

    MaterialChange("fingerboardMaterial", oldRevision.FingerboardMaterial, newRevision.FingerboardMaterial);
    MaterialChange("fingerboardMaterialConstructionGrade", oldRevision.FingerboardMaterialConstructionGrade, newRevision.FingerboardMaterialConstructionGrade);
    MaterialChange("neckMaterial", oldRevision.NeckMaterial, newRevision.NeckMaterial);
    MaterialChange("neckMaterialConstructionGrade", oldRevision.NeckMaterialConstructionGrade, newRevision.NeckMaterialConstructionGrade);
    MaterialChange("topMaterial", oldRevision.TopMaterial, newRevision.TopMaterial);
    MaterialChange("topMaterialConstructionGrade", oldRevision.TopMaterialConstructionGrade, newRevision.TopMaterialConstructionGrade);
    MaterialChange("backMaterial", oldRevision.BackMaterial, newRevision.BackMaterial);
    MaterialChange("backMaterialConstructionGrade", oldRevision.BackMaterialConstructionGrade, newRevision.BackMaterialConstructionGrade);
    MaterialChange("sidesMaterial", oldRevision.SidesMaterial, newRevision.SidesMaterial);
    MaterialChange("sidesMaterialConstructionGrade", oldRevision.SidesMaterialConstructionGrade, newRevision.SidesMaterialConstructionGrade);
    MaterialChange("bridgeMaterial", oldRevision.BridgeMaterial, newRevision.BridgeMaterial);
    MaterialChange("bridgeMaterialConstructionGrade", oldRevision.BridgeMaterialConstructionGrade, newRevision.BridgeMaterialConstructionGrade);
    MaterialChange("bindingMaterial", oldRevision.BindingMaterial, newRevision.BindingMaterial);
    MaterialChange("saddleMaterial", oldRevision.SaddleMaterial, newRevision.SaddleMaterial);
    MaterialChange("nutMaterial", oldRevision.NutMaterial, newRevision.NutMaterial);
    MaterialChange("bridgePinMaterial", oldRevision.BridgePinMaterial, newRevision.BridgePinMaterial);
    return diff;

    void ScalarChange<T>(string field, T oldValue, T newValue)
    {
      if (!EqualityComparer<T>.Default.Equals(oldValue, newValue))
        diff.Changes[field] = new Change { Old = oldValue, New = newValue };
    }

    void MaterialChange(string field, CatalogExcerptDto? oldValue, CatalogExcerptDto? newValue)
    {
      if (oldValue?.Id != newValue?.Id)
        diff.Changes[field] = new Change { Old = oldValue, New = newValue };
    }
  }
}
