using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Repository;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using System.Data;

namespace Backend.Services;

public class MaterialConstructionGradeService(
  DataContext context,
  MaterialConstructionGradeRepository repository,
  IRevisionService revisions,
  MaterialConstructionGradeRevisionIdentitySource content,
  ILogger<MaterialConstructionGradeService> logger)
{
  public Task<PagedList<MaterialConstructionGradeDto>> GetAllAsync(EntityDirectoryParams parameters)
    => repository.GetAllAsync(parameters);

  public async Task<ServiceResult<MaterialConstructionGradeDto>> GetByIdAsync(int id)
    => await repository.GetByIdAsync(id) is { } material
      ? ServiceResult<MaterialConstructionGradeDto>.Success(200, material)
      : ServiceResult<MaterialConstructionGradeDto>.Failure(404, "Construction / Grade not found.");

  public async Task<ServiceResult<MaterialConstructionGradeDto>> SaveAsync(int? id, MaterialInput input, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await IsAdminAsync(actorId))
      return ServiceResult<MaterialConstructionGradeDto>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage construction grades.");
    var name = input.Name.Trim();
    if (name.Length == 0 || name.Length > MaterialInput.MaximumNameLength)
      return ServiceResult<MaterialConstructionGradeDto>.Failure(StatusCodes.Status400BadRequest, "Names must contain between 1 and 100 characters.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var grade = id == null ? new MaterialConstructionGrade() : await context.MaterialConstructionGrades.SingleOrDefaultAsync(value => value.Id == id);
      if (grade == null) return ServiceResult<MaterialConstructionGradeDto>.Failure(StatusCodes.Status404NotFound, "Construction / Grade not found.");
      if (await repository.NameExistsAsync(name, id))
        return ServiceResult<MaterialConstructionGradeDto>.Failure(StatusCodes.Status409Conflict, "A construction grade with that name already exists.");
      var before = new { grade.Name, grade.Description };
      grade.Name = name;
      grade.Description = string.IsNullOrWhiteSpace(input.Description) ? null : MultilineText.Normalize(input.Description);
      if (id == null) context.MaterialConstructionGrades.Add(grade);
      await context.SaveChangesAsync();
      ModerationService.Record(context, actorId, id == null ? "Create construction grade" : "Update construction grade",
        "MaterialConstructionGrade", grade.Id, before, new { grade.Name, grade.Description });
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<MaterialConstructionGradeDto>.Success(id == null ? StatusCodes.Status201Created : StatusCodes.Status200OK,
        new MaterialConstructionGradeDto { Id = grade.Id, Name = grade.Name, Description = grade.Description });
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } })
    {
      logger.LogWarning(ex, "Construction grade {GradeId} changed during saving.", id);
      return ServiceResult<MaterialConstructionGradeDto>.Failure(StatusCodes.Status409Conflict, "The construction grades changed. Reload before saving.");
    }
  }

  public async Task<ServiceResult<bool>> DeleteAsync(int id, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !await IsAdminAsync(actorId))
      return ServiceResult<bool>.Failure(StatusCodes.Status403Forbidden, "Only admins can manage construction grades.");
    try
    {
      return await context.MaterialConstructionGrades.Where(value => value.Id == id).ExecuteDeleteAsync() > 0
        ? ServiceResult<bool>.Success(StatusCodes.Status204NoContent, true)
        : ServiceResult<bool>.Failure(StatusCodes.Status404NotFound, "Construction / Grade not found.");
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } })
    {
      logger.LogWarning(ex, "Construction grade {GradeId} is referenced or changed during deletion.", id);
      return ServiceResult<bool>.Failure(StatusCodes.Status409Conflict, "The construction grade is referenced by a guitar or revision and cannot be deleted.");
    }
  }

  private Task<bool> IsAdminAsync(int id)
    => context.UserRoles.AnyAsync(role => role.UserId == id && role.Role.Name == ApplicationRoles.Admin);

  public async Task<ServiceResult<RevisionHistory>> GetRevisionHistoryAsync(int id, RevisionParams parameters)
  {
    if (await repository.GetNameAsync(id) is not { } name)
      return ServiceResult<RevisionHistory>.Failure(400, $"Construction / Grade ID '{id}' does not exist");
    var page = await revisions.GetRevisionExcerptsAsync(content, parameters, id);
    return ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(name, page));
  }

  public async Task<ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>> GetRevisionSnapshotAsync(int revisionId, RevisionActor actor)
    => await repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor) is { } snapshot
      ? ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>.Success(200, snapshot)
      : ServiceResult<MaterialConstructionGradeRevisionSnapshotDto>.Failure(404, "Revision not found or user has no access.");

  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int id, int revisionId1, int revisionId2, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(revisionId1, revisionId2, id, content.EntityType,
      revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor),
      snapshot => snapshot.MaterialConstructionGradeId, CalculateDiff);

  private static RevisionDiffDto CalculateDiff(int id, MaterialConstructionGradeRevisionSnapshotDto previous, MaterialConstructionGradeRevisionSnapshotDto next)
  {
    var diff = RevisionDiffDto.FromSnapshots(id, previous, next);
    if (previous.Name != next.Name)
      diff.Changes["name"] = new Change { Old = previous.Name, New = next.Name };
    if (previous.Description != next.Description)
      diff.Changes["description"] = new Change { Old = previous.Description, New = next.Description };
    return diff;
  }
}
