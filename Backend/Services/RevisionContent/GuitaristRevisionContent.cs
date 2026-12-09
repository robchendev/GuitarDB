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

  public Task<bool> IsVerifiedAsync(int userId, Guitarist? original, GuitaristRevision proposal)
    => context.UserGuitaristVerifications.AnyAsync(v => v.UserId == userId && v.GuitaristId == proposal.GuitaristId);

  public Task<bool> ReferencesReadyAsync(GuitaristRevision revision)
  {
    var guitars = revision.PendingGuitars.Select(g => g.RevisionId).ToArray();
    var brands = revision.PendingBrands.Select(g => g.RevisionId).ToArray();
    var luthiers = revision.PendingLuthiers.Select(g => g.RevisionId).ToArray();
    if (guitars.Length + brands.Length + luthiers.Length == 0) return Task.FromResult(true);
    return context.RevisionMetadatas.Where(r => guitars.Contains(r.Id) || brands.Contains(r.Id) || luthiers.Contains(r.Id))
      .AllAsync(r => r.Status == Enums.RevisionStatus.Committed &&
        ((r.GuitarRevision != null && r.GuitarRevision.GuitarId != null)
        || (r.BrandRevision != null && r.BrandRevision.BrandId != null)
        || (r.LuthierRevision != null && r.LuthierRevision.LuthierId != null)));
  }

  private IQueryable<PendingTarget> GuitarTargets => context.GuitarRevisions.Select(r => new PendingTarget
  {
    RevisionId = r.Id,
    EntityId = r.GuitarId,
    ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
    AuthorId = r.RevisionMetadata.CreatedById,
    Status = r.RevisionMetadata.Status
  });
  private IQueryable<PendingTarget> BrandTargets => context.BrandRevisions.Select(r => new PendingTarget
  {
    RevisionId = r.Id,
    EntityId = r.BrandId,
    ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
    AuthorId = r.RevisionMetadata.CreatedById,
    Status = r.RevisionMetadata.Status
  });
  private IQueryable<PendingTarget> LuthierTargets => context.LuthierRevisions.Select(r => new PendingTarget
  {
    RevisionId = r.Id,
    EntityId = r.LuthierId,
    ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
    AuthorId = r.RevisionMetadata.CreatedById,
    Status = r.RevisionMetadata.Status
  });

  public async Task<string?> ValidateReferencesAsync(GuitaristCreateRevisionDto input, int authorId, GuitaristRevision? existing)
    => await PendingReferences.ValidateAsync(GuitarTargets, input.PendingGuitars.Select(g => g.RevisionId).ToArray(),
        existing?.PendingGuitars.Select(g => g.RevisionId) ?? [], authorId)
      ?? await PendingReferences.ValidateAsync(BrandTargets, input.BrandRevisionIds.ToArray(),
        existing?.PendingBrands.Select(g => g.RevisionId) ?? [], authorId)
      ?? await PendingReferences.ValidateAsync(LuthierTargets, input.LuthierRevisionIds.ToArray(),
        existing?.PendingLuthiers.Select(g => g.RevisionId) ?? [], authorId);

  public async Task<string?> ResolveReferencesAsync(GuitaristRevision revision)
  {
    var guitarIds = revision.PendingGuitars.Select(g => g.RevisionId).ToArray();
    var brandIds = revision.PendingBrands.Select(g => g.RevisionId).ToArray();
    var luthierIds = revision.PendingLuthiers.Select(g => g.RevisionId).ToArray();
    var guitars = guitarIds.Length == 0 ? [] : await GuitarTargets.Where(r => guitarIds.Contains(r.RevisionId)).ToListAsync();
    var brands = brandIds.Length == 0 ? [] : await BrandTargets.Where(r => brandIds.Contains(r.RevisionId)).ToListAsync();
    var luthiers = luthierIds.Length == 0 ? [] : await LuthierTargets.Where(r => luthierIds.Contains(r.RevisionId)).ToListAsync();
    var error = PendingReferences.ApprovalError(guitars, "Guitar")
      ?? PendingReferences.ApprovalError(brands, "Brand") ?? PendingReferences.ApprovalError(luthiers, "Luthier");
    if (error != null) return error;
    if (guitars.Any(r => revision.Guitars.Any(g => g.GuitarId == r.EntityId))
      || brands.Any(r => revision.Brands.Any(b => b.BrandId == r.EntityId))
      || luthiers.Any(r => revision.Luthiers.Any(l => l.LuthierId == r.EntityId)))
      return "A dependency resolves to an entry already linked. Remove the duplicate before approval.";
    var flags = revision.PendingGuitars.ToDictionary(g => g.RevisionId, g => g.IsPrimary);
    foreach (var target in guitars)
      revision.Guitars.Add(new GuitaristGuitar { GuitarId = target.EntityId!.Value, IsPrimary = flags[target.RevisionId] });
    foreach (var target in brands) revision.Brands.Add(new GuitaristBrand { BrandId = target.EntityId!.Value });
    foreach (var target in luthiers) revision.Luthiers.Add(new GuitaristLuthier { LuthierId = target.EntityId!.Value });
    revision.PendingGuitars.Clear();
    revision.PendingBrands.Clear();
    revision.PendingLuthiers.Clear();
    return null;
  }

  public Task<string?> ValidateAsync(GuitaristCreateRevisionDto input, Guitarist? entity) => ValidateContentAsync(input);
  public Task<string?> ValidateDraftAsync(GuitaristCreateRevisionDto input, Guitarist? entity) => ValidateContentAsync(input, true);

  public Task<string?> ValidateApprovalAsync(GuitaristRevision revision)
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
      Guitars = revision.Guitars.Select(g => new GuitaristGuitarInput { GuitarId = g.GuitarId, IsPrimary = g.IsPrimary }).ToList(),
      BrandIds = revision.Brands.Select(l => l.BrandId).ToList(),
      LuthierIds = revision.Luthiers.Select(l => l.LuthierId).ToList()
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
      || string.IsNullOrWhiteSpace(link.Platform) || link.Platform.Length > 100 || link.Platform.Any(char.IsControl)
      || !ExternalLink.IsValid(link.Url)))
      return "Platforms must contain at most 100 links, each with a platform name of 1-100 characters and a valid HTTP or HTTPS URL without credentials, whitespace or backslashes.";
    if (input.CountryId != null && await countries.GetByIdAsync(input.CountryId) == null)
      return $"Country ID {input.CountryId} does not exist.";
    if (input.Guitars == null || input.BrandIds == null || input.LuthierIds == null || input.Guitars.Any(g => g is null))
      return "Relationship collections cannot be null or contain null links.";
    var guitarIds = input.Guitars.Select(g => g.GuitarId).ToArray();
    if (guitarIds.Any(id => id <= 0) || guitarIds.Distinct().Count() != guitarIds.Length
      || input.BrandIds.Any(id => id <= 0) || input.BrandIds.Distinct().Count() != input.BrandIds.Count
      || input.LuthierIds.Any(id => id <= 0) || input.LuthierIds.Distinct().Count() != input.LuthierIds.Count)
      return "Relationship IDs must be positive and unique within each collection.";
    if (input.Guitars.Count(g => g.IsPrimary) > 1)
      return "Only one guitar can be primary.";
    if (guitarIds.Length > 0 && await context.Guitars.CountAsync(g => guitarIds.Contains(g.Id)) != guitarIds.Length)
      return "One or more guitars do not exist.";
    if (input.BrandIds.Count > 0 && await context.Brands.CountAsync(b => input.BrandIds.Contains(b.Id)) != input.BrandIds.Count)
      return "One or more Brands do not exist.";
    if (input.LuthierIds.Count > 0 && await context.Luthiers.CountAsync(l => input.LuthierIds.Contains(l.Id)) != input.LuthierIds.Count)
      return "One or more Luthiers do not exist.";
    return null;
  }

  public bool HasChanges(Guitarist entity, GuitaristCreateRevisionDto input)
    => HasContentChanges(entity, input)
      || input.PendingGuitars.Count > 0 || input.BrandRevisionIds.Count > 0 || input.LuthierRevisionIds.Count > 0;
  public bool HasChanges(GuitaristRevision revision, GuitaristCreateRevisionDto input)
    => HasContentChanges(revision, input)
      || !revision.PendingGuitars.OrderBy(g => g.RevisionId).Select(g => (g.RevisionId, g.IsPrimary))
        .SequenceEqual(input.PendingGuitars.OrderBy(g => g.RevisionId).Select(g => (g.RevisionId, g.IsPrimary)))
      || !revision.PendingBrands.Select(b => b.RevisionId).Order().SequenceEqual(input.BrandRevisionIds.Order())
      || !revision.PendingLuthiers.Select(l => l.RevisionId).Order().SequenceEqual(input.LuthierRevisionIds.Order());

  private static bool HasContentChanges(BaseGuitaristEntity content, GuitaristCreateRevisionDto input)
    => content.Name != input.Name.Trim()
      || content.Description != RevisionText.NormalizeDescription(input.Description)
      || content.CountryId != input.CountryId || content.Gender != input.Gender
      || !content.Websites.OrderBy(l => l.Position).Select(l => l.Url).SequenceEqual(input.Websites)
      || !content.Platforms.OrderBy(l => l.Position).Select(l => (l.Platform, l.Url))
        .SequenceEqual(input.Platforms.Select(l => (l.Platform.Trim(), l.Url)))
      || !content.Guitars.OrderBy(g => g.GuitarId).Select(g => (g.GuitarId, g.IsPrimary))
        .SequenceEqual(input.Guitars.OrderBy(g => g.GuitarId).Select(g => (g.GuitarId, g.IsPrimary)))
      || !content.Brands.Select(l => l.BrandId).Order().SequenceEqual(input.BrandIds.Order())
      || !content.Luthiers.Select(l => l.LuthierId).Order().SequenceEqual(input.LuthierIds.Order());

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
    Synchronize(revision.Guitars, input.Guitars.Select(g => new GuitaristGuitar { GuitarId = g.GuitarId, IsPrimary = g.IsPrimary }),
      g => g.GuitarId, (current, value) => current.IsPrimary = value.IsPrimary);
    Synchronize(revision.Brands, input.BrandIds.Select(id => new GuitaristBrand { BrandId = id }), l => l.BrandId);
    Synchronize(revision.Luthiers, input.LuthierIds.Select(id => new GuitaristLuthier { LuthierId = id }), l => l.LuthierId);
    Synchronize(revision.PendingGuitars, input.PendingGuitars.Select(g => new GuitaristPendingGuitar { RevisionId = g.RevisionId, IsPrimary = g.IsPrimary }),
      g => g.RevisionId, (current, value) => current.IsPrimary = value.IsPrimary);
    Synchronize(revision.PendingBrands, input.BrandRevisionIds.Select(id => new GuitaristPendingBrand { RevisionId = id }), b => b.RevisionId);
    Synchronize(revision.PendingLuthiers, input.LuthierRevisionIds.Select(id => new GuitaristPendingLuthier { RevisionId = id }), l => l.RevisionId);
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
    Synchronize(entity.Guitars, revision.Guitars.Select(g => new GuitaristGuitar { GuitarId = g.GuitarId, IsPrimary = g.IsPrimary }),
      g => g.GuitarId, (current, value) => current.IsPrimary = value.IsPrimary);
    Synchronize(entity.Brands, revision.Brands.Select(l => new GuitaristBrand { BrandId = l.BrandId }), l => l.BrandId);
    Synchronize(entity.Luthiers, revision.Luthiers.Select(l => new GuitaristLuthier { LuthierId = l.LuthierId }), l => l.LuthierId);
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
