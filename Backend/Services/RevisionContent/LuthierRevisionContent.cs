using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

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

  public Task<string?> ValidateAsync(LuthierCreateRevisionDto input, Luthier? entity)
    => ValidateAsync(input, entity, false);

  public Task<string?> ValidateAsync(LuthierCreateRevisionDto input, Luthier? entity, bool isHistoricalRevision)
    => ValidateContentAsync(input.Name, input.CountryId, input.Websites, entity?.Id, isHistoricalRevision: isHistoricalRevision);

  public Task<string?> ValidateDraftAsync(LuthierCreateRevisionDto input, Luthier? entity)
    => ValidateContentAsync(input.Name, input.CountryId, input.Websites, entity?.Id, true);

  public Task<string?> ValidateCommitAsync(LuthierRevision revision)
    => ValidateContentAsync(
      revision.Name,
      revision.CountryId,
      revision.Websites.OrderBy(l => l.Position).Select(l => l.Url).ToList(),
      revision.LuthierId);

  private async Task<string?> ValidateContentAsync(
    string name, string? countryId, List<string> websites, int? entityId, bool draft = false, bool isHistoricalRevision = false)
  {
    if (!draft && string.IsNullOrWhiteSpace(name))
      return "Name must be provided";
    if (websites == null || websites.Count > ExternalLink.MaxWebsites || websites.Any(url => !ExternalLink.IsValid(url)))
      return $"Websites must contain at most {ExternalLink.MaxWebsites} absolute HTTP or HTTPS URLs, each at most {ExternalLink.MaxUrlLength} characters, without credentials, whitespace or backslashes.";
    if (countryId != null && await countries.GetByIdAsync(countryId) == null)
      return $"Country ID {countryId} does not exist.";
    if (!draft && !isHistoricalRevision
      && await luthiers.ExistsAsync(new LuthierExistsParams { Name = name, CountryId = countryId, ExcludeId = entityId }))
      return $"Luthier '{name}' already exists.";
    return null;
  }

  public bool HasChanges(Luthier entity, LuthierCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(LuthierRevision revision, LuthierCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseLuthierEntity content, LuthierCreateRevisionDto input)
    => content.Name != input.Name
      || RevisionText.NormalizeDescription(content.Description) != RevisionText.NormalizeDescription(input.Description)
      || content.CountryId != input.CountryId
      || !content.Websites.OrderBy(l => l.Position).Select(l => l.Url).SequenceEqual(input.Websites);

  public LuthierRevision CreateSnapshot(int metadataId, Luthier? entity, LuthierCreateRevisionDto input)
  {
    var revision = new LuthierRevision(metadataId) { LuthierId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(LuthierRevision revision, LuthierCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = RevisionText.NormalizeDescription(input.Description);
    revision.CountryId = input.CountryId;
    Synchronize(revision.Websites, input.Websites.Select((url, position) => new LuthierWebsite { Position = position, Url = url }),
      l => l.Position, (current, value) => current.Url = value.Url);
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
    entity.Description = RevisionText.NormalizeDescription(revision.Description);
    entity.CountryId = revision.CountryId;
    Synchronize(entity.Websites, revision.Websites.Select(l => new LuthierWebsite { Position = l.Position, Url = l.Url }),
      l => l.Position, (current, value) => current.Url = value.Url);
  }

  private static void Synchronize<T>(ICollection<T> current, IEnumerable<T> values, Func<T, int> key, Action<T, T>? update = null)
  {
    var next = values.ToDictionary(key);
    foreach (var item in current.ToArray())
    {
      if (next.Remove(key(item), out var value)) update?.Invoke(item, value);
      else current.Remove(item);
    }
    foreach (var item in next.Values) current.Add(item);
  }

  public void Link(LuthierRevision revision, Luthier entity) => revision.Luthier = entity;
}
