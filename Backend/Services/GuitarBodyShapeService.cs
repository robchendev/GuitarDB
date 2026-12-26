using System.Data;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities.Catalog;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class GuitarBodyShapeService(DataContext context, ILogger<GuitarBodyShapeService> logger)
{
  public Task<List<CatalogExcerptDto>> GetAllAsync()
    => context.GuitarBodyShapes.OrderBy(shape => shape.Name).ThenBy(shape => shape.Id)
      .Select(shape => new CatalogExcerptDto { Id = shape.Id, Name = shape.Name }).ToListAsync();

  public async Task<ServiceResult<CatalogExcerptDto>> SaveAsync(int? id, GuitarSpecificationInput input, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await IsAdminAsync(actorId))
      return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage body shapes.");
    var name = input.Name.Trim();
    if (name.Length == 0 || name.Length > GuitarSpecificationInput.MaximumNameLength)
      return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status400BadRequest, "Names must contain between 1 and 100 characters.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var shape = id == null ? new GuitarBodyShape() : await context.GuitarBodyShapes.SingleOrDefaultAsync(value => value.Id == id);
      if (shape == null) return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status404NotFound, "Body shape not found.");
      if ((await GetAllAsync()).Any(value => value.Id != id && string.Equals(value.Name, name, StringComparison.OrdinalIgnoreCase)))
        return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status409Conflict, "A body shape with that name already exists.");
      var before = new { shape.Name };
      shape.Name = name;
      if (id == null) context.GuitarBodyShapes.Add(shape);
      await context.SaveChangesAsync();
      ModerationService.Record(context, actorId, id == null ? "Create body shape" : "Update body shape", "GuitarBodyShape", shape.Id, before, new { shape.Name });
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<CatalogExcerptDto>.Success(id == null ? StatusCodes.Status201Created : StatusCodes.Status200OK,
        new CatalogExcerptDto { Id = shape.Id, Name = shape.Name });
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } })
    {
      logger.LogWarning(ex, "Body shape {BodyShapeId} changed during saving.", id);
      return ServiceResult<CatalogExcerptDto>.Failure(StatusCodes.Status409Conflict, "The body shapes changed. Reload before saving.");
    }
  }

  public async Task<ServiceResult<bool>> DeleteAsync(int id, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await IsAdminAsync(actorId))
      return ServiceResult<bool>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage body shapes.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var shape = await context.GuitarBodyShapes.SingleOrDefaultAsync(value => value.Id == id);
      if (shape == null) return ServiceResult<bool>.Failure(StatusCodes.Status404NotFound, "Body shape not found.");
      if (await context.Guitars.AnyAsync(guitar => guitar.GuitarBodyShapeId == id)
        || await context.GuitarRevisions.AnyAsync(revision => revision.GuitarBodyShapeId == id))
        return ServiceResult<bool>.Failure(StatusCodes.Status409Conflict, "Body shapes referenced by a guitar or revision cannot be deleted.");
      ModerationService.Record(context, actorId, "Delete body shape", "GuitarBodyShape", id, new { shape.Name }, new { Deleted = true });
      context.GuitarBodyShapes.Remove(shape);
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<bool>.Success(StatusCodes.Status204NoContent, true);
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } })
    {
      logger.LogWarning(ex, "Body shape {BodyShapeId} is referenced or changed during deletion.", id);
      return ServiceResult<bool>.Failure(StatusCodes.Status409Conflict, "The body shape is in use or changed. Reload before deleting.");
    }
  }

  private Task<bool> IsAdminAsync(int id)
    => context.UserRoles.AnyAsync(role => role.UserId == id && role.Role.Name == ApplicationRoles.Admin);
}
