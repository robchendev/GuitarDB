using System.Data;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;

namespace Backend.Repository;

public class GuitarRepository(DataContext context) : IGuitarRepository
{
  public async Task<GuitarSpecificationOptionsDto> GetSpecificationOptionsAsync()
    => new()
    {
      BodyShapes = await context.GuitarBodyShapes.OrderBy(s => s.Name).ThenBy(s => s.Id)
        .Select(s => new CatalogExcerptDto { Id = s.Id, Name = s.Name }).ToListAsync(),
      BracingTypes = await context.GuitarBracingTypes.OrderBy(t => t.Name).ThenBy(t => t.Id)
        .Select(t => new CatalogExcerptDto { Id = t.Id, Name = t.Name }).ToListAsync(),
      Materials = await context.Materials.OrderBy(m => m.Name).ThenBy(m => m.Id)
        .Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }).ToListAsync(),
      MaterialConstructionGrades = await context.MaterialConstructionGrades.OrderBy(m => m.Name).ThenBy(m => m.Id)
        .Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }).ToListAsync()
    };

  public Task<bool> GuitarBodyShapeExistsAsync(int id) => context.GuitarBodyShapes.AnyAsync(s => s.Id == id);
  public Task<bool> GuitarBracingTypeExistsAsync(int id) => context.GuitarBracingTypes.AnyAsync(t => t.Id == id);
  public async Task<bool> MaterialsExistAsync(int[] ids)
    => await context.Materials.CountAsync(m => ids.Contains(m.Id)) == ids.Length;
  public async Task<bool> MaterialConstructionGradesExistAsync(int[] ids)
    => await context.MaterialConstructionGrades.CountAsync(m => ids.Contains(m.Id)) == ids.Length;

  public async Task<GuitarDto?> GetByIdAsync(int id)
  {
    return await Project(context.Guitars.Where(g => g.Id == id), true, countVotes: false)
      .SingleOrDefaultAsync();
  }

  public Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters)
  {
    var name = string.IsNullOrWhiteSpace(parameters.Name) ? null : parameters.Name.ToLower();
    return parameters.Sort == "popularity"
      ? PopularityPageAsync(parameters, name)
      : FilterTreeQuery.PageAsync(context, parameters, name, query => Project(query));
  }

  private async Task<PagedList<GuitarDto>> PopularityPageAsync(GuitarSearchParams parameters, string? name)
  {
    ArgumentOutOfRangeException.ThrowIfLessThan(parameters.Page, 1);
    ArgumentOutOfRangeException.ThrowIfLessThan(parameters.PageSize, 1);

    await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.RepeatableRead);
    var candidates = FilterTreeQuery.ApplyScalarFilters(context, parameters, name);
    var total = await candidates.CountAsync();
    var offset = ((long)parameters.Page - 1) * parameters.PageSize;
    var publicVotes = context.SoundProfileVotes.Where(vote =>
      (vote.Guitar.GuitarType == GuitarType.Acoustic || vote.Guitar.GuitarType == GuitarType.Classical) &&
      !context.Users.Any(voter => !voter.CountVotes && voter.Id == vote.UserId));
    if (parameters.Id.HasValue || name is not null || parameters.Filters?.Conditions().Any() == true)
      publicVotes = publicVotes.Where(vote => candidates.Select(guitar => guitar.Id).Contains(vote.GuitarId));
    var counts = publicVotes.GroupBy(vote => vote.GuitarId)
      .Select(group => new { GuitarId = group.Key, Votes = (int?)group.Count() });
    var ranked = from guitar in candidates
                 join count in counts on guitar.Id equals count.GuitarId into votes
                 from count in votes.DefaultIfEmpty()
                 select new { guitar.Id, Votes = count.Votes ?? 0 };
    var page = offset >= total ? [] : await ranked.OrderByDescending(guitar => guitar.Votes)
      .ThenByDescending(guitar => guitar.Id).Skip((int)offset).Take(parameters.PageSize).ToArrayAsync();
    var ids = page.Select(guitar => guitar.Id).ToArray();
    var items = ids.Length == 0 ? [] : await Project(context.Guitars.Where(g => ids.Contains(g.Id)), countVotes: false).ToListAsync();
    var byId = items.ToDictionary(g => g.Id);
    var ordered = page.Select(guitar =>
    {
      var item = byId[guitar.Id];
      item.Votes = guitar.Votes;
      return item;
    }).ToArray();
    await transaction.CommitAsync();
    return new PagedList<GuitarDto>(ordered, total, parameters.Page, parameters.PageSize);
  }

  public Task<List<GuitarOptionDto>> LookupAsync(
    EntityDirectoryParams parameters)
  {
    var query = context.Guitars.AsQueryable();
    if (parameters.Id != null) query = query.Where(r => r.Id == parameters.Id);
    return RelationshipLookup.Apply(query.OrderByDescending(r => r.Id), parameters.Name,
        r => r.Name, r => (r.Brand == null ? "" : r.Brand.Name + " ") + r.Name)
      .Take(20)
      .Select(e => new GuitarOptionDto { Id = e.Id, Name = e.Name, Brand = e.Brand == null ? null : e.Brand.Name })
      .ToListAsync();
  }

  private IQueryable<GuitarDto> Project(IQueryable<Guitar> query, bool includeBase = false, bool countVotes = true)
    => query.Select(g => new GuitarDto
    {
      Id = g.Id,
      Votes = countVotes && (g.GuitarType == GuitarType.Acoustic || g.GuitarType == GuitarType.Classical) ? g.SoundProfileVotes.Count(vote =>
        !context.Users.Where(voter => !voter.CountVotes).Select(voter => voter.Id).Contains(vote.UserId)) : 0,
      BaseRevisionId = includeBase ? g.Revisions.Where(r => r.RevisionMetadata.Status == Enums.RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault() : null,
      Name = g.Name,
      Description = g.Description,
      Brand = g.Brand == null ? null : new BrandExcerptDto
      {
        Id = g.Brand.Id,
        Name = g.Brand.Name
      },
      Luthier = g.Luthier == null ? null : new LuthierExcerptDto
      {
        Id = g.Luthier.Id,
        Name = g.Luthier.Name
      },
      Country = g.Country == null ? null : new CountryExcerptDto
      {
        Id = g.Country.Id,
        Name = g.Country.Name
      },
      GuitarType = g.GuitarType,
      GuitarBodyShape = g.GuitarBodyShape == null ? null : new CatalogExcerptDto { Id = g.GuitarBodyShape.Id, Name = g.GuitarBodyShape.Name },
      GuitarBracingType = g.GuitarBracingType == null ? null : new CatalogExcerptDto { Id = g.GuitarBracingType.Id, Name = g.GuitarBracingType.Name },
      NumberOfStrings = g.NumberOfStrings,
      NumberOfFrets = g.NumberOfFrets,
      ScaleLength = g.ScaleLength,
      IsLeftHanded = g.IsLeftHanded,
      WeightGrams = g.WeightGrams,
      NutWidthMm = g.NutWidthMm,
      NeckJoint = g.NeckJoint,
      FingerboardRadiusType = g.FingerboardRadiusType,
      FingerboardRadiusMm = g.FingerboardRadiusMm,
      FingerboardEndRadiusMm = g.FingerboardEndRadiusMm,
      LockingTuners = g.LockingTuners,
      TunerGearRatio = g.TunerGearRatio,
      TunerMachineHead = g.TunerMachineHead == null ? null : new TunerMachineHeadExcerptDto
      {
        Id = g.TunerMachineHead.Id,
        Name = g.TunerMachineHead.Name,
        Brand = g.TunerMachineHead.Brand == null ? null : new BrandExcerptDto { Id = g.TunerMachineHead.Brand.Id, Name = g.TunerMachineHead.Brand.Name }
      },
      HasOnboardPreamp = g.HasOnboardPreamp,
      BodyConstruction = g.BodyConstruction,
      HasVibrato = g.HasVibrato,
      BridgeStringLocking = g.BridgeStringLocking,
      NutStringLocking = g.NutStringLocking,
      SupportsCoilSplitting = g.SupportsCoilSplitting,
      SupportsCoilTapping = g.SupportsCoilTapping,
      BodyMaterial = g.BodyMaterialId == null ? null : new CatalogExcerptDto { Id = g.BodyMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BodyMaterialId).Select(m => m.Name).First() },
      Pickups = includeBase ? g.Pickups.OrderBy(p => p.Ordinal)
        .Select(p => new GuitarPickupDto
        {
          Ordinal = p.Ordinal,
          PickupText = p.PickupText,
          Position = p.Position,
          Pickup = p.Pickup == null ? null : new PickupExcerptDto
          {
            Id = p.Pickup.Id,
            Name = p.Pickup.Name,
            Brand = p.Pickup.Brand == null ? null : new BrandExcerptDto { Id = p.Pickup.Brand.Id, Name = p.Pickup.Brand.Name },
            SensingTechnologies = p.Pickup.SensingTechnologies,
            MagneticCoilConstruction = p.Pickup.MagneticCoilConstruction,
            PowerRequirement = p.Pickup.PowerRequirement
          }
        }).ToList() : new List<GuitarPickupDto>(),
      StringSet = includeBase && g.StringSet != null ? new StringSetExcerptDto
      {
        Id = g.StringSet.Id,
        Name = g.StringSet.Name,
        Brand = g.StringSet.Brand == null ? null : new BrandExcerptDto { Id = g.StringSet.Brand.Id, Name = g.StringSet.Brand.Name },
        WrapMaterial = g.StringSet.WrapMaterial,
        Gauge = g.StringSet.Gauge
      } : null,
      FingerboardMaterial = g.FingerboardMaterialId == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.FingerboardMaterialId).Select(m => m.Name).First() },
      FingerboardMaterialConstructionGrade = g.FingerboardMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == g.FingerboardMaterialConstructionGradeId).Select(m => m.Name).First() },
      NeckMaterial = g.NeckMaterialId == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.NeckMaterialId).Select(m => m.Name).First() },
      NeckMaterialConstructionGrade = g.NeckMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == g.NeckMaterialConstructionGradeId).Select(m => m.Name).First() },
      TopMaterial = g.TopMaterialId == null ? null : new CatalogExcerptDto { Id = g.TopMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.TopMaterialId).Select(m => m.Name).First() },
      TopMaterialConstructionGrade = g.TopMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = g.TopMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == g.TopMaterialConstructionGradeId).Select(m => m.Name).First() },
      BackMaterial = g.BackMaterialId == null ? null : new CatalogExcerptDto { Id = g.BackMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BackMaterialId).Select(m => m.Name).First() },
      BackMaterialConstructionGrade = g.BackMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = g.BackMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == g.BackMaterialConstructionGradeId).Select(m => m.Name).First() },
      SidesMaterial = g.SidesMaterialId == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.SidesMaterialId).Select(m => m.Name).First() },
      SidesMaterialConstructionGrade = g.SidesMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == g.SidesMaterialConstructionGradeId).Select(m => m.Name).First() },
      BridgeMaterial = g.BridgeMaterialId == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BridgeMaterialId).Select(m => m.Name).First() },
      BridgeMaterialConstructionGrade = g.BridgeMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == g.BridgeMaterialConstructionGradeId).Select(m => m.Name).First() },
      BindingMaterial = g.BindingMaterialId == null ? null : new CatalogExcerptDto { Id = g.BindingMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BindingMaterialId).Select(m => m.Name).First() },
      SaddleMaterial = g.SaddleMaterialId == null ? null : new CatalogExcerptDto { Id = g.SaddleMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.SaddleMaterialId).Select(m => m.Name).First() },
      NutMaterial = g.NutMaterialId == null ? null : new CatalogExcerptDto { Id = g.NutMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.NutMaterialId).Select(m => m.Name).First() },
      BridgePinMaterial = g.BridgePinMaterialId == null ? null : new CatalogExcerptDto { Id = g.BridgePinMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BridgePinMaterialId).Select(m => m.Name).First() },
    });

  public async Task<bool> DeleteAsync(int id)
  {
    var guitar = await context.Guitars.SingleOrDefaultAsync(g => g.Id == id);
    if (guitar == null) return false;
    context.Guitars.Remove(guitar);
    return true;
  }

  public async Task<bool> ExistsAsync(GuitarExistsParams @params)
  {
    string normalizedName = @params.Name.ToLowerInvariant();
    var query = context.Guitars.Where(g =>
      EF.Property<string>(g, "NormalizedName") == normalizedName &&
      (@params.BrandId != null
        ? g.BrandId == @params.BrandId
        : g.BrandId == null && g.LuthierId == @params.LuthierId));
    if (@params.ExcludeId.HasValue)
      query = query.Where(g => g.Id != @params.ExcludeId.Value);
    return await query.AnyAsync();
  }

  public Task<GuitarRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId = null)
    => context.GuitarRevisions
      .Where(r => r.Id == revisionId)
      .VisibleTo(userId)
      .Select(r => new
      {
        r.Id,
        r.GuitarId,
        r.RevisionMetadata,
        r.Name,
        r.Description,
        r.Brand,
        r.Country,
        r.Luthier,
        r.GuitarType,
        r.GuitarBodyShape,
        r.NumberOfStrings,
        r.NumberOfFrets,
        r.ScaleLength,
        r.IsLeftHanded,
        r.WeightGrams,
        r.NutWidthMm,
        r.NeckJoint,
        r.FingerboardRadiusType,
        r.FingerboardRadiusMm,
        r.FingerboardEndRadiusMm,
        r.LockingTuners,
        r.TunerGearRatio,
        r.TunerMachineHead,
        r.HasOnboardPreamp,
        r.SupportsCoilSplitting,
        r.SupportsCoilTapping,
        r.Pickups,
        r.StringSet,
        r.FingerboardMaterialId,
        r.FingerboardMaterialConstructionGradeId,
        r.NeckMaterialId,
        r.NeckMaterialConstructionGradeId,
        r.BindingMaterialId,
        r.NutMaterialId,
        r.BridgeMaterialId,
        r.BridgeMaterialConstructionGradeId,
        r.SaddleMaterialId,
        GuitarBracingTypeId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).GuitarBracingTypeId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).GuitarBracingTypeId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).GuitarBracingTypeId : null,
        TopMaterialId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).TopMaterialId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).TopMaterialId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).TopMaterialId : null,
        TopMaterialConstructionGradeId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).TopMaterialConstructionGradeId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).TopMaterialConstructionGradeId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).TopMaterialConstructionGradeId : null,
        BackMaterialId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).BackMaterialId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).BackMaterialId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).BackMaterialId : null,
        BackMaterialConstructionGradeId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).BackMaterialConstructionGradeId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).BackMaterialConstructionGradeId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).BackMaterialConstructionGradeId : null,
        SidesMaterialId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).SidesMaterialId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).SidesMaterialId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).SidesMaterialId : null,
        SidesMaterialConstructionGradeId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).SidesMaterialConstructionGradeId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).SidesMaterialConstructionGradeId
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).SidesMaterialConstructionGradeId : null,
        BridgePinMaterialId = r is AcousticGuitarRevision ? ((AcousticGuitarRevision)r).BridgePinMaterialId
          : r is ClassicalGuitarRevision ? ((ClassicalGuitarRevision)r).BridgePinMaterialId : null,
        BodyMaterialId = r is SolidBodyElectricGuitarRevision ? ((SolidBodyElectricGuitarRevision)r).BodyMaterialId : null,
        BodyConstruction = r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).BodyConstruction : null,
        HasVibrato = r is SolidBodyElectricGuitarRevision ? ((SolidBodyElectricGuitarRevision)r).HasVibrato
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).HasVibrato : null,
        BridgeStringLocking = r is SolidBodyElectricGuitarRevision ? ((SolidBodyElectricGuitarRevision)r).BridgeStringLocking
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).BridgeStringLocking : null,
        NutStringLocking = r is SolidBodyElectricGuitarRevision ? ((SolidBodyElectricGuitarRevision)r).NutStringLocking
          : r is HollowOrSemiHollowElectricGuitarRevision ? ((HollowOrSemiHollowElectricGuitarRevision)r).NutStringLocking : null
      })
      .Select(r => new GuitarRevisionSnapshotDto
      {
        Id = r.Id,
        GuitarId = r.GuitarId,
        Version = r.RevisionMetadata.Version,
        ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
        RowVersion = r.RevisionMetadata.RowVersion,
        Status = r.RevisionMetadata.Status.ToString(),
        Name = r.Name,
        Description = r.Description,
        Brand = r.Brand == null ? null : new BrandExcerptDto
        {
          Id = r.Brand.Id,
          Name = r.Brand.Name
        },
        Country = r.Country == null ? null : new CountryExcerptDto
        {
          Id = r.Country.Id,
          Name = r.Country.Name
        },
        Luthier = r.Luthier == null ? null : new LuthierExcerptDto
        {
          Id = r.Luthier.Id,
          Name = r.Luthier.Name
        },
        GuitarType = r.GuitarType,
        GuitarBodyShape = r.GuitarBodyShape == null ? null : new CatalogExcerptDto { Id = r.GuitarBodyShape.Id, Name = r.GuitarBodyShape.Name },
        GuitarBracingType = r.GuitarBracingTypeId == null ? null : new CatalogExcerptDto { Id = r.GuitarBracingTypeId.Value, Name = context.GuitarBracingTypes.Where(t => t.Id == r.GuitarBracingTypeId).Select(t => t.Name).First() },
        NumberOfStrings = r.NumberOfStrings,
        NumberOfFrets = r.NumberOfFrets,
        ScaleLength = r.ScaleLength,
        IsLeftHanded = r.IsLeftHanded,
        WeightGrams = r.WeightGrams,
        NutWidthMm = r.NutWidthMm,
        NeckJoint = r.NeckJoint,
        FingerboardRadiusType = r.FingerboardRadiusType,
        FingerboardRadiusMm = r.FingerboardRadiusMm,
        FingerboardEndRadiusMm = r.FingerboardEndRadiusMm,
        LockingTuners = r.LockingTuners,
        TunerGearRatio = r.TunerGearRatio,
        TunerMachineHead = r.TunerMachineHead == null ? null : new TunerMachineHeadExcerptDto
        {
          Id = r.TunerMachineHead.Id,
          Name = r.TunerMachineHead.Name,
          Brand = r.TunerMachineHead.Brand == null ? null : new BrandExcerptDto { Id = r.TunerMachineHead.Brand.Id, Name = r.TunerMachineHead.Brand.Name }
        },
        HasOnboardPreamp = r.HasOnboardPreamp,
        BodyConstruction = r.BodyConstruction,
        HasVibrato = r.HasVibrato,
        BridgeStringLocking = r.BridgeStringLocking,
        NutStringLocking = r.NutStringLocking,
        SupportsCoilSplitting = r.SupportsCoilSplitting,
        SupportsCoilTapping = r.SupportsCoilTapping,
        BodyMaterial = r.BodyMaterialId == null ? null : new CatalogExcerptDto { Id = r.BodyMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BodyMaterialId).Select(m => m.Name).First() },
        Pickups = r.Pickups.OrderBy(p => p.Ordinal)
          .Select(p => new GuitarPickupDto
          {
            Ordinal = p.Ordinal,
            PickupText = p.PickupText,
            Position = p.Position,
            Pickup = p.Pickup == null ? null : new PickupExcerptDto
            {
              Id = p.Pickup.Id,
              Name = p.Pickup.Name,
              Brand = p.Pickup.Brand == null ? null : new BrandExcerptDto { Id = p.Pickup.Brand.Id, Name = p.Pickup.Brand.Name },
              SensingTechnologies = p.Pickup.SensingTechnologies,
              MagneticCoilConstruction = p.Pickup.MagneticCoilConstruction,
              PowerRequirement = p.Pickup.PowerRequirement
            }
          }).ToList(),
        StringSet = r.StringSet == null ? null : new StringSetExcerptDto
        {
          Id = r.StringSet.Id,
          Name = r.StringSet.Name,
          Brand = r.StringSet.Brand == null ? null : new BrandExcerptDto { Id = r.StringSet.Brand.Id, Name = r.StringSet.Brand.Name },
          WrapMaterial = r.StringSet.WrapMaterial,
          Gauge = r.StringSet.Gauge
        },
        // Resolve labels by key in the same statement without making the planner reorder 22 more joins.
        FingerboardMaterial = r.FingerboardMaterialId == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.FingerboardMaterialId).Select(m => m.Name).First() },
        FingerboardMaterialConstructionGrade = r.FingerboardMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == r.FingerboardMaterialConstructionGradeId).Select(m => m.Name).First() },
        NeckMaterial = r.NeckMaterialId == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.NeckMaterialId).Select(m => m.Name).First() },
        NeckMaterialConstructionGrade = r.NeckMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == r.NeckMaterialConstructionGradeId).Select(m => m.Name).First() },
        TopMaterial = r.TopMaterialId == null ? null : new CatalogExcerptDto { Id = r.TopMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.TopMaterialId).Select(m => m.Name).First() },
        TopMaterialConstructionGrade = r.TopMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = r.TopMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == r.TopMaterialConstructionGradeId).Select(m => m.Name).First() },
        BackMaterial = r.BackMaterialId == null ? null : new CatalogExcerptDto { Id = r.BackMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BackMaterialId).Select(m => m.Name).First() },
        BackMaterialConstructionGrade = r.BackMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = r.BackMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == r.BackMaterialConstructionGradeId).Select(m => m.Name).First() },
        SidesMaterial = r.SidesMaterialId == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.SidesMaterialId).Select(m => m.Name).First() },
        SidesMaterialConstructionGrade = r.SidesMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == r.SidesMaterialConstructionGradeId).Select(m => m.Name).First() },
        BridgeMaterial = r.BridgeMaterialId == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BridgeMaterialId).Select(m => m.Name).First() },
        BridgeMaterialConstructionGrade = r.BridgeMaterialConstructionGradeId == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialConstructionGradeId.Value, Name = context.MaterialConstructionGrades.Where(m => m.Id == r.BridgeMaterialConstructionGradeId).Select(m => m.Name).First() },
        BindingMaterial = r.BindingMaterialId == null ? null : new CatalogExcerptDto { Id = r.BindingMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BindingMaterialId).Select(m => m.Name).First() },
        SaddleMaterial = r.SaddleMaterialId == null ? null : new CatalogExcerptDto { Id = r.SaddleMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.SaddleMaterialId).Select(m => m.Name).First() },
        NutMaterial = r.NutMaterialId == null ? null : new CatalogExcerptDto { Id = r.NutMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.NutMaterialId).Select(m => m.Name).First() },
        BridgePinMaterial = r.BridgePinMaterialId == null ? null : new CatalogExcerptDto { Id = r.BridgePinMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BridgePinMaterialId).Select(m => m.Name).First() },
        Comment = r.RevisionMetadata.Comment,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();
}
