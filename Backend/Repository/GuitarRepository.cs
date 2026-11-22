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

  private IQueryable<GuitarDto> Project(IQueryable<Guitar> query, bool includeBase = false)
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
      FingerboardMaterial = g.FingerboardMaterialId == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.FingerboardMaterialId).Select(m => m.Name).First() },
      FingerboardMaterialConstruction = g.FingerboardMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == g.FingerboardMaterialConstructionId).Select(m => m.Name).First() },
      FingerboardMaterialGrade = g.FingerboardMaterialGradeId == null ? null : new CatalogExcerptDto { Id = g.FingerboardMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == g.FingerboardMaterialGradeId).Select(m => m.Name).First() },
      NeckMaterial = g.NeckMaterialId == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.NeckMaterialId).Select(m => m.Name).First() },
      NeckMaterialConstruction = g.NeckMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == g.NeckMaterialConstructionId).Select(m => m.Name).First() },
      NeckMaterialGrade = g.NeckMaterialGradeId == null ? null : new CatalogExcerptDto { Id = g.NeckMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == g.NeckMaterialGradeId).Select(m => m.Name).First() },
      TopMaterial = g.TopMaterialId == null ? null : new CatalogExcerptDto { Id = g.TopMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.TopMaterialId).Select(m => m.Name).First() },
      TopMaterialConstruction = g.TopMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = g.TopMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == g.TopMaterialConstructionId).Select(m => m.Name).First() },
      TopMaterialGrade = g.TopMaterialGradeId == null ? null : new CatalogExcerptDto { Id = g.TopMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == g.TopMaterialGradeId).Select(m => m.Name).First() },
      BackMaterial = g.BackMaterialId == null ? null : new CatalogExcerptDto { Id = g.BackMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BackMaterialId).Select(m => m.Name).First() },
      BackMaterialConstruction = g.BackMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = g.BackMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == g.BackMaterialConstructionId).Select(m => m.Name).First() },
      BackMaterialGrade = g.BackMaterialGradeId == null ? null : new CatalogExcerptDto { Id = g.BackMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == g.BackMaterialGradeId).Select(m => m.Name).First() },
      SidesMaterial = g.SidesMaterialId == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.SidesMaterialId).Select(m => m.Name).First() },
      SidesMaterialConstruction = g.SidesMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == g.SidesMaterialConstructionId).Select(m => m.Name).First() },
      SidesMaterialGrade = g.SidesMaterialGradeId == null ? null : new CatalogExcerptDto { Id = g.SidesMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == g.SidesMaterialGradeId).Select(m => m.Name).First() },
      BridgeMaterial = g.BridgeMaterialId == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialId.Value, Name = context.Materials.Where(m => m.Id == g.BridgeMaterialId).Select(m => m.Name).First() },
      BridgeMaterialConstruction = g.BridgeMaterialConstructionId == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialConstructionId.Value, Name = context.MaterialConstructions.Where(m => m.Id == g.BridgeMaterialConstructionId).Select(m => m.Name).First() },
      BridgeMaterialGrade = g.BridgeMaterialGradeId == null ? null : new CatalogExcerptDto { Id = g.BridgeMaterialGradeId.Value, Name = context.MaterialGrades.Where(m => m.Id == g.BridgeMaterialGradeId).Select(m => m.Name).First() },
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
