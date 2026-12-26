using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;
using System.Data;
using Npgsql;

namespace Backend.Services;

public class MaterialService(
  DataContext context,
  MaterialRepository repository,
  ILogger<MaterialService> logger)
{
  public Task<PagedList<MaterialDto>> GetAllAsync(EntityDirectoryParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<MaterialDto>> GetByIdAsync(int id)
    => await repository.GetByIdAsync(id) is { } material
      ? ServiceResult<MaterialDto>.Success(200, material)
      : ServiceResult<MaterialDto>.Failure(404, "Material not found.");

  public async Task<ServiceResult<int>> DeleteAsync(int id)
  {
    if (id <= 0)
      return ServiceResult<int>.Failure(400, "Choose an existing material ID.");
    try
    {
      return await repository.DeleteAsync(id)
        ? ServiceResult<int>.Success(204, id)
        : ServiceResult<int>.Failure(404, "Material not found.");
    }
    catch (PostgresException ex) when (ex.SqlState == PostgresErrorCodes.ForeignKeyViolation)
    {
      logger.LogWarning(ex, "Referenced material {MaterialId} cannot be deleted.", id);
      return ServiceResult<int>.Failure(409, "This material is referenced by a guitar or revision and cannot be deleted.");
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Material {MaterialId} changed during deletion.", id);
      return ServiceResult<int>.Failure(409, "The material changed. Refresh before trying again.");
    }
  }

  public async Task<ServiceResult<MaterialDto>> SaveAsync(int? id, MaterialInput input, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await context.UserRoles.AnyAsync(role => role.UserId == actorId && role.Role.Name == ApplicationRoles.Admin))
      return ServiceResult<MaterialDto>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage materials.");
    var name = input.Name.Trim();
    if (name.Length == 0 || name.Length > MaterialInput.MaximumNameLength)
      return ServiceResult<MaterialDto>.Failure(StatusCodes.Status400BadRequest, "Names must contain between 1 and 100 characters.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var material = id == null ? new Material() : await context.Materials.SingleOrDefaultAsync(value => value.Id == id);
      if (material == null) return ServiceResult<MaterialDto>.Failure(StatusCodes.Status404NotFound, "Material not found.");
      if (await repository.NameExistsAsync(name, id))
        return ServiceResult<MaterialDto>.Failure(StatusCodes.Status409Conflict, "A material with that name already exists.");
      var before = new { material.Name, material.Description };
      material.Name = name;
      material.Description = string.IsNullOrWhiteSpace(input.Description) ? null : MultilineText.Normalize(input.Description);
      if (id == null) context.Materials.Add(material);
      await context.SaveChangesAsync();
      ModerationService.Record(context, actorId, id == null ? "Create material" : "Update material", "Material", material.Id,
        before, new { material.Name, material.Description });
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<MaterialDto>.Success(id == null ? StatusCodes.Status201Created : StatusCodes.Status200OK,
        new MaterialDto { Id = material.Id, Name = material.Name, Description = material.Description });
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } })
    {
      logger.LogWarning(ex, "Material {MaterialId} changed during saving.", id);
      return ServiceResult<MaterialDto>.Failure(StatusCodes.Status409Conflict, "The materials changed. Reload before saving.");
    }
  }
}
