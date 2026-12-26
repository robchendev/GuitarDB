using System.Data;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class GuitarBracingTypeService(DataContext context, ILogger<GuitarBracingTypeService> logger)
{
  public Task<List<CatalogExcerptDto>> GetAllAsync()
    => context.GuitarBracingTypes.OrderBy(bracing => bracing.Name).ThenBy(bracing => bracing.Id)
      .Select(bracing => new CatalogExcerptDto { Id = bracing.Id, Name = bracing.Name }).ToListAsync();

  public async Task<ServiceResult<CatalogExcerptDto>> SaveAsync(int? id, GuitarSpecificationInput input, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await IsAdminAsync(actorId))
      return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage bracing types.");
    var name = input.Name.Trim();
    if (name.Length == 0 || name.Length > GuitarSpecificationInput.MaximumNameLength)
      return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status400BadRequest, "Names must contain between 1 and 100 characters.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var bracing = id == null ? new GuitarBracingType() : await context.GuitarBracingTypes.SingleOrDefaultAsync(value => value.Id == id);
      if (bracing == null) return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status404NotFound, "Bracing type not found.");
      if ((await GetAllAsync()).Any(value => value.Id != id && string.Equals(value.Name, name, StringComparison.OrdinalIgnoreCase)))
        return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status409Conflict, "A bracing type with that name already exists.");
      var before = new { bracing.Name };
      bracing.Name = name;
      if (id == null) context.GuitarBracingTypes.Add(bracing);
      await context.SaveChangesAsync();
      ModerationService.Record(context, actorId, id == null ? "Create bracing type" : "Update bracing type", "GuitarBracingType", bracing.Id, before, new { bracing.Name });
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<CatalogExcerptDto>.Success(id == null ? StatusCodes.Status201Created : StatusCodes.Status200OK,
        new CatalogExcerptDto { Id = bracing.Id, Name = bracing.Name });
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } })
    {
      logger.LogWarning(ex, "Bracing type {BracingTypeId} changed during saving.", id);
      return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status409Conflict, "The bracing types changed. Reload before saving.");
    }
  }

  public async Task<ServiceResult<bool>> DeleteAsync(int id, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await IsAdminAsync(actorId))
      return ServiceResult<bool>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage bracing types.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var bracing = await context.GuitarBracingTypes.SingleOrDefaultAsync(value => value.Id == id);
      if (bracing == null) return ServiceResult<bool>.Failure(StatusCodes.Status404NotFound, "Bracing type not found.");
      if (await context.Guitars.AnyAsync(guitar => guitar.GuitarBracingTypeId == id)
        || await context.GuitarRevisions.OfType<AcousticGuitarRevision>().AnyAsync(revision => revision.GuitarBracingTypeId == id)
        || await context.GuitarRevisions.OfType<ClassicalGuitarRevision>().AnyAsync(revision => revision.GuitarBracingTypeId == id)
        || await context.GuitarRevisions.OfType<HollowOrSemiHollowElectricGuitarRevision>().AnyAsync(revision => revision.GuitarBracingTypeId == id))
        return ServiceResult<bool>.Failure(StatusCodes.Status409Conflict, "Bracing types referenced by a guitar or revision cannot be deleted.");
      ModerationService.Record(context, actorId, "Delete bracing type", "GuitarBracingType", id, new { bracing.Name }, new { Deleted = true });
      context.GuitarBracingTypes.Remove(bracing);
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<bool>.Success(StatusCodes.Status204NoContent, true);
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } })
    {
      logger.LogWarning(ex, "Bracing type {BracingTypeId} is referenced or changed during deletion.", id);
      return ServiceResult<bool>.Failure(StatusCodes.Status409Conflict, "The bracing type is in use or changed. Reload before deleting.");
    }
  }

  private Task<bool> IsAdminAsync(int id)
    => context.UserRoles.AnyAsync(role => role.UserId == id && role.Role.Name == ApplicationRoles.Admin);
}
