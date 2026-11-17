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
        .Select(t => new CatalogExcerptDto { Id = t.Id, Name = t.Name }).ToListAsync()
    };

  public Task<bool> GuitarTypeExistsAsync(int id) => context.GuitarTypes.AnyAsync(t => t.Id == id);
  public Task<bool> GuitarBodyShapeExistsAsync(int id) => context.GuitarBodyShapes.AnyAsync(s => s.Id == id);
  public Task<bool> GuitarBracingTypeExistsAsync(int id) => context.GuitarBracingTypes.AnyAsync(t => t.Id == id);

  public async Task<GuitarDto?> GetByIdAsync(int id)
  {
    return await Project(context.Guitars.Where(g => g.Id == id))
      .SingleOrDefaultAsync();
  }

  public async Task<PagedList<GuitarDto>> GetAllAsync(GuitarSearchParams guitarParams)
  {
    var query = context.Guitars.AsQueryable();

    if (!string.IsNullOrWhiteSpace(guitarParams.Name))
    {
      var normalizedName = guitarParams.Name.ToLower();
      query = query.Where(g => g.Name.ToLower().Contains(normalizedName));
    }

    var dtoQuery = Project(query).OrderByDescending(g => g.Id);

    return await PagedList<GuitarDto>.CreateAsync(dtoQuery, guitarParams.Page, guitarParams.PageSize);
  }

  private static IQueryable<GuitarDto> Project(IQueryable<Guitar> query)
    => query.Select(g => new GuitarDto
    {
      Id = g.Id,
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
        Comment = r.RevisionMetadata.Comment,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();
}
