using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services.RevisionContent;

public class GuitaristRevisionContent(DataContext context, ICountryRepository countries)
  : IRevisionContent<Guitarist, GuitaristRevision, GuitaristCreateRevisionDto>
{
  public string EntityType => "Guitarist";
  public IQueryable<RevisionIdentity> Identities => context.GuitaristRevisions.Select(r => new RevisionIdentity
  {
    RevisionId = r.Id,
    EntityId = r.GuitaristId,
    EntityType = "Guitarist",
    EntityName = r.Name
  });

  public int? GetEntityId(GuitaristRevision revision) => revision.GuitaristId;

  public Task<string?> ValidateAsync(GuitaristCreateRevisionDto input, Guitarist? entity) => ValidateContentAsync(input);
  public Task<string?> ValidateDraftAsync(GuitaristCreateRevisionDto input, Guitarist? entity) => ValidateContentAsync(input, true);

  public Task<string?> ValidateCommitAsync(GuitaristRevision revision)
    => ValidateContentAsync(new GuitaristCreateRevisionDto
    {
      Name = revision.Name,
      Comment = revision.RevisionMetadata.Comment,
      Description = revision.Description,
      CountryId = revision.CountryId,
      Gender = revision.Gender,
      Websites = revision.Websites.OrderBy(l => l.Position).Select(l => l.Url).ToList(),
      Platforms = revision.Platforms.OrderBy(l => l.Position)
        .Select(l => new GuitaristPlatformDto { Platform = l.Platform, Url = l.Url }).ToList(),
      Guitars = revision.Guitars.Select(g => new GuitaristGuitarInput
      {
        GuitarId = g.GuitarId,
        IsPrimary = g.IsPrimary,
        StartDate = g.StartDate,
        EndDate = g.EndDate
      }).ToList(),
      Brands = revision.Brands.Select(l => new GuitaristBrandInput { BrandId = l.BrandId, StartDate = l.StartDate, EndDate = l.EndDate }).ToList(),
      Luthiers = revision.Luthiers.Select(l => new GuitaristLuthierInput { LuthierId = l.LuthierId, StartDate = l.StartDate, EndDate = l.EndDate }).ToList()
    });

  private async Task<string?> ValidateContentAsync(GuitaristCreateRevisionDto input, bool draft = false)
  {
    if ((!draft && string.IsNullOrWhiteSpace(input.Name)) || input.Name.Length > 100)
      return "Name must contain between 1 and 100 characters.";
    if (input.Description?.Length > 2000)
      return "Description must be at most 2000 characters long.";
    if (input.Gender != null && !Enum.IsDefined(input.Gender.Value))
      return "Gender must be 1, 2, 3 or null.";
    if (input.Websites == null || input.Websites.Count > 10 || input.Websites.Any(url => !ExternalLink.IsValid(url)))
      return "Websites must contain at most 10 absolute HTTP or HTTPS URLs, each at most 2048 characters, without credentials, whitespace or backslashes.";
    if (input.Platforms == null || input.Platforms.Count > 100 || input.Platforms.Any(link => link == null
      || !StreamingPlatforms.IsValid(link.Platform)
      || !ExternalLink.IsValid(link.Url)))
      return "Platforms must contain at most 100 links. Select YouTube, Apple Music, Amazon Music, Spotify, YouTube Music, Deezer or Other, and use a valid HTTP or HTTPS URL without credentials, whitespace or backslashes.";
    if (input.CountryId != null && await countries.GetByIdAsync(input.CountryId) == null)
      return $"Country ID {input.CountryId} does not exist.";
    if (input.Guitars == null || input.Brands == null || input.Luthiers == null
      || input.Guitars.Any(g => g is null) || input.Brands.Any(g => g is null) || input.Luthiers.Any(g => g is null))
      return "Relationship collections cannot be null or contain null links.";
    var guitarIds = input.Guitars.Select(g => g.GuitarId).ToArray();
    var brandIds = input.Brands.Select(g => g.BrandId).ToArray();
    var luthierIds = input.Luthiers.Select(g => g.LuthierId).ToArray();
    if (guitarIds.Any(id => id <= 0) || guitarIds.Distinct().Count() != guitarIds.Length
      || brandIds.Any(id => id <= 0) || brandIds.Distinct().Count() != brandIds.Length
      || luthierIds.Any(id => id <= 0) || luthierIds.Distinct().Count() != luthierIds.Length)
      return "Relationship IDs must be positive and unique within each collection.";
    if (input.Guitars.Cast<GuitaristRelationshipInput>().Concat(input.Brands).Concat(input.Luthiers)
      .Any(g => g.StartDate > g.EndDate))
      return "A relationship's end date must be on or after its start date.";
    if (input.Guitars.Count(g => g.IsPrimary) > 1)
      return "Only one guitar can be primary.";
    if (guitarIds.Length > 0 && await context.Guitars.CountAsync(g => guitarIds.Contains(g.Id)) != guitarIds.Length)
      return "One or more guitars do not exist.";
    if (brandIds.Length > 0 && await context.Brands.CountAsync(b => brandIds.Contains(b.Id)) != brandIds.Length)
      return "One or more Brands do not exist.";
    if (luthierIds.Length > 0 && await context.Luthiers.CountAsync(l => luthierIds.Contains(l.Id)) != luthierIds.Length)
      return "One or more Luthiers do not exist.";
    return null;
  }

  public bool HasChanges(Guitarist entity, GuitaristCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(GuitaristRevision revision, GuitaristCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseGuitaristEntity content, GuitaristCreateRevisionDto input)
    => content.Name != input.Name.Trim()
      || content.Description != RevisionText.NormalizeDescription(input.Description)
      || content.CountryId != input.CountryId || content.Gender != input.Gender
      || !content.Websites.OrderBy(l => l.Position).Select(l => l.Url).SequenceEqual(input.Websites)
      || !content.Platforms.OrderBy(l => l.Position).Select(l => (l.Platform, l.Url))
        .SequenceEqual(input.Platforms.Select(l => (l.Platform.Trim(), l.Url)))
      || !content.Guitars.OrderBy(g => g.GuitarId).Select(g => (g.GuitarId, g.IsPrimary, g.StartDate, g.EndDate))
        .SequenceEqual(input.Guitars.OrderBy(g => g.GuitarId).Select(g => (g.GuitarId, g.IsPrimary, g.StartDate, g.EndDate)))
      || !content.Brands.OrderBy(g => g.BrandId).Select(g => (g.BrandId, g.StartDate, g.EndDate))
        .SequenceEqual(input.Brands.OrderBy(g => g.BrandId).Select(g => (g.BrandId, g.StartDate, g.EndDate)))
      || !content.Luthiers.OrderBy(g => g.LuthierId).Select(g => (g.LuthierId, g.StartDate, g.EndDate))
        .SequenceEqual(input.Luthiers.OrderBy(g => g.LuthierId).Select(g => (g.LuthierId, g.StartDate, g.EndDate)));

  public GuitaristRevision CreateSnapshot(int metadataId, Guitarist? entity, GuitaristCreateRevisionDto input)
  {
    var revision = new GuitaristRevision(metadataId) { GuitaristId = entity?.Id };
    UpdateSnapshot(revision, input);
    return revision;
  }

  public void UpdateSnapshot(GuitaristRevision revision, GuitaristCreateRevisionDto input)
  {
    revision.Name = input.Name.Trim();
    revision.Description = RevisionText.NormalizeDescription(input.Description);
    revision.CountryId = input.CountryId;
    revision.Gender = input.Gender;
    Synchronize(revision.Websites, input.Websites.Select((url, position) => new GuitaristWebsite { Position = position, Url = url }),
      l => l.Position, (current, value) => current.Url = value.Url);
    Synchronize(revision.Platforms, input.Platforms.Select((link, position) => new GuitaristPlatform
    {
      Position = position,
      Platform = link.Platform.Trim(),
      Url = link.Url
    }), l => l.Position, (current, value) => { current.Platform = value.Platform; current.Url = value.Url; });
    Synchronize(revision.Guitars, input.Guitars.Select(g => new GuitaristGuitar
    {
      GuitarId = g.GuitarId,
      IsPrimary = g.IsPrimary,
      StartDate = g.StartDate,
      EndDate = g.EndDate
    }), g => g.GuitarId, (current, value) => { current.IsPrimary = value.IsPrimary; current.StartDate = value.StartDate; current.EndDate = value.EndDate; });
    Synchronize(revision.Brands, input.Brands.Select(g => new GuitaristBrand { BrandId = g.BrandId, StartDate = g.StartDate, EndDate = g.EndDate }),
      g => g.BrandId, (current, value) => { current.StartDate = value.StartDate; current.EndDate = value.EndDate; });
    Synchronize(revision.Luthiers, input.Luthiers.Select(g => new GuitaristLuthier { LuthierId = g.LuthierId, StartDate = g.StartDate, EndDate = g.EndDate }),
      g => g.LuthierId, (current, value) => { current.StartDate = value.StartDate; current.EndDate = value.EndDate; });
  }

  public Guitarist CreateEntity(GuitaristRevision revision)
  {
    var entity = new Guitarist();
    Apply(revision, entity);
    return entity;
  }

  public void Apply(GuitaristRevision revision, Guitarist entity)
  {
    entity.Name = revision.Name;
    entity.Description = revision.Description;
    entity.CountryId = revision.CountryId;
    entity.Gender = revision.Gender;
    Synchronize(entity.Websites, revision.Websites.Select(l => new GuitaristWebsite { Position = l.Position, Url = l.Url }),
      l => l.Position, (current, value) => current.Url = value.Url);
    Synchronize(entity.Platforms, revision.Platforms.Select(l => new GuitaristPlatform { Position = l.Position, Platform = l.Platform, Url = l.Url }),
      l => l.Position, (current, value) => { current.Platform = value.Platform; current.Url = value.Url; });
    Synchronize(entity.Guitars, revision.Guitars.Select(g => new GuitaristGuitar
    {
      GuitarId = g.GuitarId,
      IsPrimary = g.IsPrimary,
      StartDate = g.StartDate,
      EndDate = g.EndDate
    }), g => g.GuitarId, (current, value) => { current.IsPrimary = value.IsPrimary; current.StartDate = value.StartDate; current.EndDate = value.EndDate; });
    Synchronize(entity.Brands, revision.Brands.Select(g => new GuitaristBrand { BrandId = g.BrandId, StartDate = g.StartDate, EndDate = g.EndDate }),
      g => g.BrandId, (current, value) => { current.StartDate = value.StartDate; current.EndDate = value.EndDate; });
    Synchronize(entity.Luthiers, revision.Luthiers.Select(g => new GuitaristLuthier { LuthierId = g.LuthierId, StartDate = g.StartDate, EndDate = g.EndDate }),
      g => g.LuthierId, (current, value) => { current.StartDate = value.StartDate; current.EndDate = value.EndDate; });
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

  public void Link(GuitaristRevision revision, Guitarist entity) => revision.Guitarist = entity;
}
