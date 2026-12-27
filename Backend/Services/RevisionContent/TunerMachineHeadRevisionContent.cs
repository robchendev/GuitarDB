using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class TunerMachineHeadRevisionContent(DataContext context, ITunerMachineHeadRepository tuners, IBrandRepository brands)
  : IRevisionContent<TunerMachineHead, TunerMachineHeadRevision, TunerMachineHeadCreateRevisionDto>
{
  public string EntityType => "Tuner machine head";

  public IQueryable<RevisionIdentity> Identities => context.TunerMachineHeadRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.TunerMachineHeadId,
    EntityType = "Tuner machine head",
    EntityName = ((r.Brand == null ? "" : r.Brand.Name + " ") + r.Name).Trim()
  });

  public int? GetEntityId(TunerMachineHeadRevision revision) => revision.TunerMachineHeadId;

  public Task<string?> ValidateAsync(TunerMachineHeadCreateRevisionDto input, TunerMachineHead? entity)
    => ValidateAsync(input, entity, false);

  public Task<string?> ValidateAsync(TunerMachineHeadCreateRevisionDto input, TunerMachineHead? entity, bool isHistoricalRevision)
    => ValidateContentAsync(input.Name, input.BrandId, entity?.Id, isHistoricalRevision);

  public Task<string?> ValidateDraftAsync(TunerMachineHeadCreateRevisionDto input, TunerMachineHead? entity)
    => ValidateBrandAsync(input.BrandId);

  public Task<string?> ValidateCommitAsync(TunerMachineHeadRevision revision)
    => ValidateContentAsync(revision.Name, revision.BrandId, revision.TunerMachineHeadId);

  private async Task<string?> ValidateContentAsync(string name, int? brandId, int? entityId, bool isHistoricalRevision = false)
  {
    if (string.IsNullOrWhiteSpace(name)) return "Tuner machine head model is required.";
    return await ValidateBrandAsync(brandId)
      ?? (!isHistoricalRevision && await tuners.ExistsAsync(name.Trim(), brandId, entityId)
        ? $"Tuner machine head '{name.Trim()}' already exists for this brand." : null);
  }

  private async Task<string?> ValidateBrandAsync(int? brandId)
    => brandId is int id && !await brands.ExistsByIdAsync(id) ? $"Brand ID {id} does not exist." : null;

  public bool HasChanges(TunerMachineHead entity, TunerMachineHeadCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(TunerMachineHeadRevision revision, TunerMachineHeadCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseTunerMachineHeadEntity content, TunerMachineHeadCreateRevisionDto input)
    => content.BrandId != input.BrandId || content.Name != input.Name.Trim()
      || NormalizeDescription(content.Description) != NormalizeDescription(input.Description);

  private static string? NormalizeDescription(string? description)
    => string.IsNullOrWhiteSpace(description) ? null : MultilineText.Normalize(description);

  public TunerMachineHeadRevision CreateSnapshot(int metadataId, TunerMachineHead? entity, TunerMachineHeadCreateRevisionDto input)
  {
    var revision = new TunerMachineHeadRevision(metadataId) { TunerMachineHeadId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(TunerMachineHeadRevision revision, TunerMachineHeadCreateRevisionDto input)
  {
    revision.BrandId = input.BrandId;
    revision.Name = input.Name.Trim();
    revision.Description = NormalizeDescription(input.Description);
  }

  public TunerMachineHead CreateEntity(TunerMachineHeadRevision revision)
  {
    var tuner = new TunerMachineHead();
    Apply(revision, tuner);
    return tuner;
  }

  public void Apply(TunerMachineHeadRevision revision, TunerMachineHead entity)
  {
    entity.BrandId = revision.BrandId;
    entity.Name = revision.Name;
    entity.Description = revision.Description;
  }

  public void Link(TunerMachineHeadRevision revision, TunerMachineHead entity) => revision.TunerMachineHead = entity;
}
