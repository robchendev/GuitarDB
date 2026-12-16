using System.Data;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class TutorialTagService(DataContext context)
{
  public Task<List<TutorialTagDto>> GetAllAsync()
    => context.TutorialTags.OrderBy(t => t.Name).ThenBy(t => t.Id)
      .Select(t => new TutorialTagDto(t.Id, t.Name, t.ParentId)).ToListAsync();

  public async Task<ServiceResult<TutorialTagDto>> SaveAsync(int? id, TutorialTagInput input, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !actor.IsModerator)
      return ServiceResult<TutorialTagDto>.Failure(403, "Only moderators can manage tutorial tags.");
    var name = input.Name?.Trim();
    if (string.IsNullOrWhiteSpace(name) || name.Length > 100)
      return ServiceResult<TutorialTagDto>.Failure(400, "Tag names must contain between 1 and 100 characters.");
    try
    {
      await using var tx = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var tag = id == null ? new TutorialTag() : await context.TutorialTags.SingleOrDefaultAsync(t => t.Id == id);
      if (tag == null) return ServiceResult<TutorialTagDto>.Failure(404, "Tag not found.");
      var tree = await GetAllAsync();
      if (input.ParentId.HasValue && tree.All(t => t.Id != input.ParentId))
        return ServiceResult<TutorialTagDto>.Failure(400, "Parent tag not found.");
      if (id.HasValue && input.ParentId.HasValue && TutorialRepository.Descendants(tree, id.Value).Contains(input.ParentId.Value))
        return ServiceResult<TutorialTagDto>.Failure(400, "A tag cannot be moved under itself or its descendants.");
      if (tree.Any(t => t.Id != id && string.Equals(t.Name, name, StringComparison.OrdinalIgnoreCase)))
        return ServiceResult<TutorialTagDto>.Failure(409, "A tutorial tag with that name already exists.");
      var before = new { tag.Name, tag.ParentId };
      tag.Name = name;
      tag.ParentId = input.ParentId;
      if (id == null) context.TutorialTags.Add(tag);
      await context.SaveChangesAsync();
      ModerationService.Record(context, actorId, id == null ? "Create tag" : "Update tag", "TutorialTag", tag.Id,
        before, new { tag.Name, tag.ParentId });
      await context.SaveChangesAsync();
      await tx.CommitAsync();
      return ServiceResult<TutorialTagDto>.Success(id == null ? 201 : 200, new(tag.Id, tag.Name, tag.ParentId));
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.UniqueViolation } })
    {
      return ServiceResult<TutorialTagDto>.Failure(409, "The tag tree changed or this name is already in use. Reload before saving.");
    }
  }

  public async Task<ServiceResult<bool>> DeleteAsync(int id, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !actor.IsModerator)
      return ServiceResult<bool>.Failure(403, "Only moderators can manage tutorial tags.");
    try
    {
      await using var tx = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var tag = await context.TutorialTags.SingleOrDefaultAsync(t => t.Id == id);
      if (tag == null) return ServiceResult<bool>.Failure(404, "Tag not found.");
      if (await context.TutorialTags.AnyAsync(t => t.ParentId == id)
        || await context.Tutorials.AnyAsync(t => t.Tags.Any(value => value.Id == id))
        || await context.TutorialRevisions.AnyAsync(t => t.Tags.Any(value => value.Id == id)))
        return ServiceResult<bool>.Failure(409, "Tags with children or tutorial revisions cannot be deleted.");
      ModerationService.Record(context, actorId, "Delete tag", "TutorialTag", id, new { tag.Name, tag.ParentId }, new { Deleted = true });
      context.TutorialTags.Remove(tag);
      await context.SaveChangesAsync();
      await tx.CommitAsync();
      return ServiceResult<bool>.Success(204, true);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex)
      || ex is DbUpdateException { InnerException: PostgresException { SqlState: PostgresErrorCodes.ForeignKeyViolation } })
    {
      return ServiceResult<bool>.Failure(409, "The tag is in use or the tag tree changed. Reload before deleting.");
    }
  }
}
