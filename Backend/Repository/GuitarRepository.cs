using System.Linq.Expressions;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;

namespace Backend.Repository;

public class GuitarRepository(DataContext context) : IGuitarRepository
{
  public async Task<GuitarSpecificationOptionsDto> GetSpecificationOptionsAsync()
    => new()
    {
      GuitarTypes = await context.GuitarTypes.OrderBy(t => t.Name).ThenBy(t => t.Id)
        .Select(t => new CatalogExcerptDto { Id = t.Id, Name = t.Name }).ToListAsync(),
      BodyShapes = await context.GuitarBodyShapes.OrderBy(s => s.Name).ThenBy(s => s.Id)
        .Select(s => new CatalogExcerptDto { Id = s.Id, Name = s.Name }).ToListAsync(),
      BracingTypes = await context.GuitarBracingTypes.OrderBy(t => t.Name).ThenBy(t => t.Id)
        .Select(t => new CatalogExcerptDto { Id = t.Id, Name = t.Name }).ToListAsync(),
      Materials = await context.Materials.OrderBy(m => m.Name).ThenBy(m => m.Id)
        .Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }).ToListAsync(),
      MaterialConstructions = await context.MaterialConstructions.OrderBy(m => m.Name).ThenBy(m => m.Id)
        .Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }).ToListAsync(),
      MaterialGrades = await context.MaterialGrades.OrderBy(m => m.Name).ThenBy(m => m.Id)
        .Select(m => new CatalogExcerptDto { Id = m.Id, Name = m.Name }).ToListAsync()
    };

  public Task<bool> GuitarTypeExistsAsync(int id) => context.GuitarTypes.AnyAsync(t => t.Id == id);
  public Task<bool> GuitarBodyShapeExistsAsync(int id) => context.GuitarBodyShapes.AnyAsync(s => s.Id == id);
  public Task<bool> GuitarBracingTypeExistsAsync(int id) => context.GuitarBracingTypes.AnyAsync(t => t.Id == id);
  public async Task<bool> MaterialsExistAsync(int[] ids)
    => await context.Materials.CountAsync(m => ids.Contains(m.Id)) == ids.Length;
  public async Task<bool> MaterialConstructionsExistAsync(int[] ids)
    => await context.MaterialConstructions.CountAsync(m => ids.Contains(m.Id)) == ids.Length;
  public async Task<bool> MaterialGradesExistAsync(int[] ids)
    => await context.MaterialGrades.CountAsync(m => ids.Contains(m.Id)) == ids.Length;

  public async Task<GuitarDto?> GetByIdAsync(int id)
  {
    return await Project(context.Guitars.Where(g => g.Id == id), true)
      .SingleOrDefaultAsync();
  }

  private IQueryable<Guitar> Search(GuitarSearchParams guitarParams)
  {
    var query = context.Guitars.AsQueryable();
    if (guitarParams.Id != null)
      query = query.Where(g => g.Id == guitarParams.Id);

    if (!string.IsNullOrWhiteSpace(guitarParams.Name))
    {
      var normalizedName = guitarParams.Name.ToLower();
      query = query.Where(g => g.Name.ToLower().Contains(normalizedName));
    }

    return ApplyCatalogFilters(query, guitarParams);
  }

  private static IQueryable<Guitar> ApplyCatalogFilters(IQueryable<Guitar> query, GuitarSearchParams parameters)
  {
    var group = parameters.Filters ?? LegacyMakerFilters(parameters);
    var guitar = Expression.Parameter(typeof(Guitar));
    var predicate = BuildFilter(group, guitar);
    return predicate is null ? query : query.Where(Expression.Lambda<Func<Guitar, bool>>(predicate, guitar));
  }

  private static GuitarFilterGroup LegacyMakerFilters(GuitarSearchParams parameters)
  {
    List<GuitarFilter> filters = [];
    if (parameters.BrandId is int brandId)
      filters.Add(new GuitarFilterCondition(GuitarFilterField.BrandId, brandId));
    if (parameters.LuthierId is int luthierId)
      filters.Add(new GuitarFilterCondition(GuitarFilterField.LuthierId, luthierId));
    return new GuitarFilterGroup(parameters.Match, filters);
  }

  private static Expression? BuildFilter(GuitarFilterGroup group, ParameterExpression guitar)
  {
    Expression? combined = null;
    foreach (var item in group.Items)
    {
      var condition = item switch
      {
        GuitarFilterGroup nested => BuildFilter(nested, guitar),
        GuitarFilterCondition leaf => BuildCondition(leaf, guitar),
        _ => throw new InvalidOperationException("Unsupported guitar filter.")
      };
      if (condition is null)
        continue;
      combined = combined is null ? condition : group.Match == CatalogFilterMatch.Any
        ? Expression.OrElse(combined, condition)
        : Expression.AndAlso(combined, condition);
    }
    return combined;
  }

  private static Expression BuildCondition(GuitarFilterCondition condition, ParameterExpression guitar)
  {
    var value = condition.Value;
    Expression<Func<Guitar, bool>> predicate = condition.Field switch
    {
      GuitarFilterField.BrandId => guitar => guitar.BrandId == value,
      GuitarFilterField.LuthierId => guitar => guitar.LuthierId == value,
      _ => throw new InvalidOperationException("Unsupported guitar filter field.")
    };
    return ReplacingExpressionVisitor.Replace(predicate.Parameters[0], guitar, predicate.Body);
  }

  public Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters)
    => PagedList<GuitarDto>.CreateAsync(Project(Search(parameters)).OrderByDescending(g => g.Id), parameters.Page, parameters.PageSize);

  public Task<List<RelationshipOptionDto>> LookupAsync(GuitarSearchParams parameters, int? userId = null)
    => RelationshipLookup.ReadAsync(
      context.Guitars.Select(g => new RelationshipOptionDto { Id = g.Id, RevisionId = null, Name = g.Name }),
      context.GuitarRevisions.Where(r => userId != null && r.RevisionMetadata.CreatedById == userId
        && r.GuitarId == null && r.RevisionMetadata.ParentRevisionId == null && r.RevisionMetadata.Status == Enums.RevisionStatus.Pending)
        .Select(r => new RelationshipOptionDto { Id = null, RevisionId = r.Id, Name = r.Name }),
      parameters.Name, parameters.Id, parameters.RevisionId);

  private static IQueryable<GuitarDto> Project(IQueryable<Guitar> query, bool includeBase = false)
    => query.Select(g => new GuitarDto
    {
      Id = g.Id,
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
      GuitarType = g.GuitarType == null ? null : new CatalogExcerptDto { Id = g.GuitarType.Id, Name = g.GuitarType.Name },
      GuitarBodyShape = g.GuitarBodyShape == null ? null : new CatalogExcerptDto { Id = g.GuitarBodyShape.Id, Name = g.GuitarBodyShape.Name },
      GuitarBracingType = g.GuitarBracingType == null ? null : new CatalogExcerptDto { Id = g.GuitarBracingType.Id, Name = g.GuitarBracingType.Name },
      NumberOfStrings = g.NumberOfStrings,
      NumberOfFrets = g.NumberOfFrets,
      ScaleLength = g.ScaleLength,
      IsLeftHanded = g.IsLeftHanded,
      WeightGrams = g.WeightGrams,
      FingerboardMaterial = g.FingerboardMaterial == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterial.Id, Name = g.FingerboardMaterial.Name },
      FingerboardMaterialConstruction = g.FingerboardMaterialConstruction == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialConstruction.Id, Name = g.FingerboardMaterialConstruction.Name },
      FingerboardMaterialGrade = g.FingerboardMaterialGrade == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialGrade.Id, Name = g.FingerboardMaterialGrade.Name },
      NeckMaterial = g.NeckMaterial == null ? null : new CatalogExcerptDto { Id = g.NeckMaterial.Id, Name = g.NeckMaterial.Name },
      NeckMaterialConstruction = g.NeckMaterialConstruction == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialConstruction.Id, Name = g.NeckMaterialConstruction.Name },
      NeckMaterialGrade = g.NeckMaterialGrade == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialGrade.Id, Name = g.NeckMaterialGrade.Name },
      TopMaterial = g.TopMaterial == null ? null : new CatalogExcerptDto { Id = g.TopMaterial.Id, Name = g.TopMaterial.Name },
      TopMaterialConstruction = g.TopMaterialConstruction == null ? null : new CatalogExcerptDto { Id = g.TopMaterialConstruction.Id, Name = g.TopMaterialConstruction.Name },
      TopMaterialGrade = g.TopMaterialGrade == null ? null : new CatalogExcerptDto { Id = g.TopMaterialGrade.Id, Name = g.TopMaterialGrade.Name },
      BackMaterial = g.BackMaterial == null ? null : new CatalogExcerptDto { Id = g.BackMaterial.Id, Name = g.BackMaterial.Name },
      BackMaterialConstruction = g.BackMaterialConstruction == null ? null : new CatalogExcerptDto { Id = g.BackMaterialConstruction.Id, Name = g.BackMaterialConstruction.Name },
      BackMaterialGrade = g.BackMaterialGrade == null ? null : new CatalogExcerptDto { Id = g.BackMaterialGrade.Id, Name = g.BackMaterialGrade.Name },
      SidesMaterial = g.SidesMaterial == null ? null : new CatalogExcerptDto { Id = g.SidesMaterial.Id, Name = g.SidesMaterial.Name },
      SidesMaterialConstruction = g.SidesMaterialConstruction == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialConstruction.Id, Name = g.SidesMaterialConstruction.Name },
      SidesMaterialGrade = g.SidesMaterialGrade == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialGrade.Id, Name = g.SidesMaterialGrade.Name },
      BridgeMaterial = g.BridgeMaterial == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterial.Id, Name = g.BridgeMaterial.Name },
      BridgeMaterialConstruction = g.BridgeMaterialConstruction == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialConstruction.Id, Name = g.BridgeMaterialConstruction.Name },
      BridgeMaterialGrade = g.BridgeMaterialGrade == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialGrade.Id, Name = g.BridgeMaterialGrade.Name },
      BindingMaterial = g.BindingMaterial == null ? null : new CatalogExcerptDto { Id = g.BindingMaterial.Id, Name = g.BindingMaterial.Name },
      SaddleMaterial = g.SaddleMaterial == null ? null : new CatalogExcerptDto { Id = g.SaddleMaterial.Id, Name = g.SaddleMaterial.Name },
      NutMaterial = g.NutMaterial == null ? null : new CatalogExcerptDto { Id = g.NutMaterial.Id, Name = g.NutMaterial.Name },
      BridgePinMaterial = g.BridgePinMaterial == null ? null : new CatalogExcerptDto { Id = g.BridgePinMaterial.Id, Name = g.BridgePinMaterial.Name },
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

  public Task<GuitarRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, bool userIsModerator, int? userId = null)
    => context.GuitarRevisions
      .Where(r => r.Id == revisionId)
      .VisibleTo(userIsModerator, userId)
      .Select(r => new GuitarRevisionSnapshotDto
      {
        Id = r.Id,
        GuitarId = r.GuitarId,
        PendingBrand = r.BrandRevision == null ? null : new RevisionDependencyDto
        {
          Field = "brand",
          EntityType = "Brand",
          RevisionId = r.BrandRevision.Id,
          EntityId = r.BrandRevision.BrandId,
          Name = r.BrandRevision.Name,
          Status = r.BrandRevision.RevisionMetadata.Status.ToString()
        },
        PendingLuthier = r.LuthierRevision == null ? null : new RevisionDependencyDto
        {
          Field = "luthier",
          EntityType = "Luthier",
          RevisionId = r.LuthierRevision.Id,
          EntityId = r.LuthierRevision.LuthierId,
          Name = r.LuthierRevision.Name,
          Status = r.LuthierRevision.RevisionMetadata.Status.ToString()
        },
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
        GuitarType = r.GuitarType == null ? null : new CatalogExcerptDto { Id = r.GuitarType.Id, Name = r.GuitarType.Name },
        GuitarBodyShape = r.GuitarBodyShape == null ? null : new CatalogExcerptDto { Id = r.GuitarBodyShape.Id, Name = r.GuitarBodyShape.Name },
        GuitarBracingType = r.GuitarBracingType == null ? null : new CatalogExcerptDto { Id = r.GuitarBracingType.Id, Name = r.GuitarBracingType.Name },
        NumberOfStrings = r.NumberOfStrings,
        NumberOfFrets = r.NumberOfFrets,
        ScaleLength = r.ScaleLength,
        IsLeftHanded = r.IsLeftHanded,
        WeightGrams = r.WeightGrams,
        FingerboardMaterial = r.FingerboardMaterial == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterial.Id, Name = r.FingerboardMaterial.Name },
        FingerboardMaterialConstruction = r.FingerboardMaterialConstruction == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialConstruction.Id, Name = r.FingerboardMaterialConstruction.Name },
        FingerboardMaterialGrade = r.FingerboardMaterialGrade == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialGrade.Id, Name = r.FingerboardMaterialGrade.Name },
        NeckMaterial = r.NeckMaterial == null ? null : new CatalogExcerptDto { Id = r.NeckMaterial.Id, Name = r.NeckMaterial.Name },
        NeckMaterialConstruction = r.NeckMaterialConstruction == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialConstruction.Id, Name = r.NeckMaterialConstruction.Name },
        NeckMaterialGrade = r.NeckMaterialGrade == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialGrade.Id, Name = r.NeckMaterialGrade.Name },
        TopMaterial = r.TopMaterial == null ? null : new CatalogExcerptDto { Id = r.TopMaterial.Id, Name = r.TopMaterial.Name },
        TopMaterialConstruction = r.TopMaterialConstruction == null ? null : new CatalogExcerptDto { Id = r.TopMaterialConstruction.Id, Name = r.TopMaterialConstruction.Name },
        TopMaterialGrade = r.TopMaterialGrade == null ? null : new CatalogExcerptDto { Id = r.TopMaterialGrade.Id, Name = r.TopMaterialGrade.Name },
        BackMaterial = r.BackMaterial == null ? null : new CatalogExcerptDto { Id = r.BackMaterial.Id, Name = r.BackMaterial.Name },
        BackMaterialConstruction = r.BackMaterialConstruction == null ? null : new CatalogExcerptDto { Id = r.BackMaterialConstruction.Id, Name = r.BackMaterialConstruction.Name },
        BackMaterialGrade = r.BackMaterialGrade == null ? null : new CatalogExcerptDto { Id = r.BackMaterialGrade.Id, Name = r.BackMaterialGrade.Name },
        SidesMaterial = r.SidesMaterial == null ? null : new CatalogExcerptDto { Id = r.SidesMaterial.Id, Name = r.SidesMaterial.Name },
        SidesMaterialConstruction = r.SidesMaterialConstruction == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialConstruction.Id, Name = r.SidesMaterialConstruction.Name },
        SidesMaterialGrade = r.SidesMaterialGrade == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialGrade.Id, Name = r.SidesMaterialGrade.Name },
        BridgeMaterial = r.BridgeMaterial == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterial.Id, Name = r.BridgeMaterial.Name },
        BridgeMaterialConstruction = r.BridgeMaterialConstruction == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialConstruction.Id, Name = r.BridgeMaterialConstruction.Name },
        BridgeMaterialGrade = r.BridgeMaterialGrade == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialGrade.Id, Name = r.BridgeMaterialGrade.Name },
        BindingMaterial = r.BindingMaterial == null ? null : new CatalogExcerptDto { Id = r.BindingMaterial.Id, Name = r.BindingMaterial.Name },
        SaddleMaterial = r.SaddleMaterial == null ? null : new CatalogExcerptDto { Id = r.SaddleMaterial.Id, Name = r.SaddleMaterial.Name },
        NutMaterial = r.NutMaterial == null ? null : new CatalogExcerptDto { Id = r.NutMaterial.Id, Name = r.NutMaterial.Name },
        BridgePinMaterial = r.BridgePinMaterial == null ? null : new CatalogExcerptDto { Id = r.BridgePinMaterial.Id, Name = r.BridgePinMaterial.Name },
        Comment = r.RevisionMetadata.Comment,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();
}
