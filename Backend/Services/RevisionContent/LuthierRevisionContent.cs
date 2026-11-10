using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class LuthierRevisionContent(
  DataContext context,
  ILuthierRepository luthiers,
  ICountryRepository countries
) : IRevisionContent<Luthier, LuthierRevision, LuthierCreateRevisionDto>
{
  public string EntityType => "Luthier";
  public IQueryable<RevisionIdentity> Identities => context.LuthierRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.LuthierId,
    EntityType = "Luthier",
    EntityName = r.Name
  });

  public int? GetEntityId(LuthierRevision revision) => revision.LuthierId;

  public Task<string?> ValidateAsync(LuthierCreateRevisionDto input, int? entityId)
    => ValidateContentAsync(input.Name, input.CountryId, entityId);

  public Task<string?> ValidateApprovalAsync(LuthierRevision revision)
    => ValidateContentAsync(revision.Name, revision.CountryId, revision.LuthierId);

  private async Task<string?> ValidateContentAsync(string name, string? countryId, int? entityId)
  {
    if (string.IsNullOrWhiteSpace(name))
      return "Name must be provided";
    if (countryId != null && await countries.GetByIdAsync(countryId) == null)
      return $"Country ID {countryId} does not exist.";
    if (await luthiers.ExistsAsync(new LuthierExistsParams { Name = name, CountryId = countryId, ExcludeId = entityId }))
      return $"Luthier '{name}' already exists.";
    return null;
  }

  public bool HasChanges(Luthier entity, LuthierCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(LuthierRevision revision, LuthierCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseLuthierEntity content, LuthierCreateRevisionDto input)
    => content.Name != input.Name || content.Description != input.Description || content.CountryId != input.CountryId;

  public LuthierRevision CreateSnapshot(int metadataId, int? entityId, LuthierCreateRevisionDto input)
    => new(metadataId)
    {
      LuthierId = entityId,
      Name = input.Name,
      Description = string.IsNullOrWhiteSpace(input.Description) ? null : input.Description,
      CountryId = input.CountryId
    };

  public void UpdateSnapshot(LuthierRevision revision, LuthierCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = input.Description;
    revision.CountryId = input.CountryId;
  }

  public Luthier CreateEntity(LuthierRevision revision)
  {
    var entity = new Luthier();
    Apply(revision, entity);
    return entity;
  }

  public void Apply(LuthierRevision revision, Luthier entity)
  {
    entity.Name = revision.Name;
    entity.Description = revision.Description;
    entity.CountryId = revision.CountryId;
  }

  public void Link(LuthierRevision revision, Luthier entity) => revision.Luthier = entity;
}
