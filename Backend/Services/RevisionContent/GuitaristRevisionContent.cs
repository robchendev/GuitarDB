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

  public Task<string?> ValidateApprovalAsync(GuitaristRevision revision)
    => ValidateContentAsync(new GuitaristCreateRevisionDto
    {
      Name = revision.Name,
      Comment = revision.RevisionMetadata.Comment,
      Description = revision.Description,
      CountryId = revision.CountryId,
      Gender = revision.Gender,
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

  public bool HasChanges(Guitarist entity, GuitaristCreateRevisionDto input) => HasContentChanges(entity, input);
  public bool HasChanges(GuitaristRevision revision, GuitaristCreateRevisionDto input) => HasContentChanges(revision, input);

  private static bool HasContentChanges(BaseGuitaristEntity content, GuitaristCreateRevisionDto input)
    => content.Name != input.Name.Trim()
      || content.Description != RevisionText.NormalizeDescription(input.Description)
      || content.CountryId != input.CountryId || content.Gender != input.Gender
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
    Synchronize(revision.Guitars, input.Guitars.Select(g => new GuitaristGuitar { GuitarId = g.GuitarId, IsPrimary = g.IsPrimary }),
      g => g.GuitarId, (current, value) => current.IsPrimary = value.IsPrimary);
    Synchronize(revision.Brands, input.BrandIds.Select(id => new GuitaristBrand { BrandId = id }), l => l.BrandId);
    Synchronize(revision.Luthiers, input.LuthierIds.Select(id => new GuitaristLuthier { LuthierId = id }), l => l.LuthierId);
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
