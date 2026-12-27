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

public class BrandRevisionContent(
  DataContext context,
  IBrandRepository brands,
  ICountryRepository countries
) : IRevisionContent<Brand, BrandRevision, BrandCreateRevisionDto>
{
  public string EntityType => "Brand";
  public IQueryable<RevisionIdentity> Identities => context.BrandRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.BrandId,
    EntityType = "Brand",
    EntityName = r.Name
  });

  public int? GetEntityId(BrandRevision revision) => revision.BrandId;

  public Task<string?> ValidateAsync(BrandCreateRevisionDto input, Brand? entity)
    => ValidateAsync(input, entity, false);

  public Task<string?> ValidateAsync(BrandCreateRevisionDto input, Brand? entity, bool isHistoricalRevision)
    => ValidateContentAsync(input.Name, input.CountryId, input.Websites, entity?.Id, isHistoricalRevision: isHistoricalRevision);

  public Task<string?> ValidateDraftAsync(BrandCreateRevisionDto input, Brand? entity)
    => ValidateContentAsync(input.Name, input.CountryId, input.Websites, entity?.Id, true);

  public Task<string?> ValidateCommitAsync(BrandRevision revision)
    => ValidateContentAsync(
      revision.Name,
      revision.CountryId,
      revision.Websites.OrderBy(l => l.Position).Select(l => l.Url).ToList(),
      revision.BrandId);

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
      && await brands.ExistsAsync(new BrandExistsParams { Name = name, CountryId = countryId, ExcludeId = entityId }))
      return $"Brand '{name}' already exists.";
    return null;
  }

  public bool HasChanges(Brand entity, BrandCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(BrandRevision revision, BrandCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseBrandEntity content, BrandCreateRevisionDto input)
    => content.Name != input.Name
      || RevisionText.NormalizeDescription(content.Description) != RevisionText.NormalizeDescription(input.Description)
      || content.CountryId != input.CountryId
      || !content.Websites.OrderBy(l => l.Position).Select(l => l.Url).SequenceEqual(input.Websites);

  public BrandRevision CreateSnapshot(int metadataId, Brand? entity, BrandCreateRevisionDto input)
  {
    var revision = new BrandRevision(metadataId) { BrandId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(BrandRevision revision, BrandCreateRevisionDto input)
  {
    revision.Name = input.Name;
    revision.Description = RevisionText.NormalizeDescription(input.Description);
    revision.CountryId = input.CountryId;
    Synchronize(revision.Websites, input.Websites.Select((url, position) => new BrandWebsite { Position = position, Url = url }),
      l => l.Position, (current, value) => current.Url = value.Url);
  }

  public Brand CreateEntity(BrandRevision revision)
  {
    var entity = new Brand();
    Apply(revision, entity);
    return entity;
  }

  public void Apply(BrandRevision revision, Brand entity)
  {
    entity.Name = revision.Name;
    entity.Description = RevisionText.NormalizeDescription(revision.Description);
    entity.CountryId = revision.CountryId;
    Synchronize(entity.Websites, revision.Websites.Select(l => new BrandWebsite { Position = l.Position, Url = l.Url }),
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

  public void Link(BrandRevision revision, Brand entity) => revision.Brand = entity;
}
