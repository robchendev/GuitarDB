using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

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

    return query.ApplyFilterTree(guitarParams);
  }

  public Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams parameters)
    => PagedList<GuitarDto>.CreateAsync(Project(Search(parameters)).OrderByDescending(g => g.Id), parameters.Page, parameters.PageSize);

  public Task<List<RelationshipOptionDto>> LookupAsync(CatalogLookupParams parameters, int? userId = null)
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
        // Resolve labels by key in the same statement without making the planner reorder 22 more joins.
        FingerboardMaterial = r.FingerboardMaterialId == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.FingerboardMaterialId).Select(m => m.Name).First() },
        FingerboardMaterialConstruction = r.FingerboardMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == r.FingerboardMaterialConstructionId).Select(m => m.Name).First() },
        FingerboardMaterialGrade = r.FingerboardMaterialGradeId == null ? null : new CatalogExcerptDto { Id = r.FingerboardMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == r.FingerboardMaterialGradeId).Select(m => m.Name).First() },
        NeckMaterial = r.NeckMaterialId == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.NeckMaterialId).Select(m => m.Name).First() },
        NeckMaterialConstruction = r.NeckMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == r.NeckMaterialConstructionId).Select(m => m.Name).First() },
        NeckMaterialGrade = r.NeckMaterialGradeId == null ? null : new CatalogExcerptDto { Id = r.NeckMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == r.NeckMaterialGradeId).Select(m => m.Name).First() },
        TopMaterial = r.TopMaterialId == null ? null : new CatalogExcerptDto { Id = r.TopMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.TopMaterialId).Select(m => m.Name).First() },
        TopMaterialConstruction = r.TopMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = r.TopMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == r.TopMaterialConstructionId).Select(m => m.Name).First() },
        TopMaterialGrade = r.TopMaterialGradeId == null ? null : new CatalogExcerptDto { Id = r.TopMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == r.TopMaterialGradeId).Select(m => m.Name).First() },
        BackMaterial = r.BackMaterialId == null ? null : new CatalogExcerptDto { Id = r.BackMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BackMaterialId).Select(m => m.Name).First() },
        BackMaterialConstruction = r.BackMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = r.BackMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == r.BackMaterialConstructionId).Select(m => m.Name).First() },
        BackMaterialGrade = r.BackMaterialGradeId == null ? null : new CatalogExcerptDto { Id = r.BackMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == r.BackMaterialGradeId).Select(m => m.Name).First() },
        SidesMaterial = r.SidesMaterialId == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.SidesMaterialId).Select(m => m.Name).First() },
        SidesMaterialConstruction = r.SidesMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == r.SidesMaterialConstructionId).Select(m => m.Name).First() },
        SidesMaterialGrade = r.SidesMaterialGradeId == null ? null : new CatalogExcerptDto { Id = r.SidesMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == r.SidesMaterialGradeId).Select(m => m.Name).First() },
        BridgeMaterial = r.BridgeMaterialId == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialId.Value, Name = context.Materials.Where(m => m.Id == r.BridgeMaterialId).Select(m => m.Name).First() },
        BridgeMaterialConstruction = r.BridgeMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == r.BridgeMaterialConstructionId).Select(m => m.Name).First() },
        BridgeMaterialGrade = r.BridgeMaterialGradeId == null ? null : new CatalogExcerptDto { Id = r.BridgeMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == r.BridgeMaterialGradeId).Select(m => m.Name).First() },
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
