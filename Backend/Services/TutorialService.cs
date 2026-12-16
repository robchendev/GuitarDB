using System.Data;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Interfaces.Services;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class TutorialService(
  TutorialRepository repository, DataContext context, IRevisionService revisions,
  NotationScoreRepository scores,
  IRevisionContent<Tutorial, TutorialRevision, TutorialCreateRevisionDto> content,
  ILogger<TutorialService> logger)
{
  public async Task<ServiceResult<PagedList<TutorialDto>>> GetAllAsync(TutorialSearchParams parameters, RevisionActor actor)
  {
    if (parameters.Filters is { } filters)
    {
      var ids = TagFilters(filters).ToArray();
      if (await context.TutorialTags.AnyAsync(tag => tag.IsGroupOnly && ids.Contains(tag.Id)))
        return ServiceResult<PagedList<TutorialDto>>.Failure(400, "Tag groups cannot be used as tutorial filters.");
    }
    return ServiceResult<PagedList<TutorialDto>>.Success(200,
      await repository.GetAllAsync(parameters, actor.UserId, actor.IsModerator));
  }

  private static IEnumerable<int> TagFilters(FilterNode node)
    => node is FilterCondition condition
      ? condition.Field == "tagId" ? [condition.Value.GetInt32()] : []
      : ((FilterGroup)node).Items.SelectMany(TagFilters);
  public async Task<ServiceResult<TutorialDto>> GetByIdAsync(int id, RevisionActor actor)
    => await repository.GetByIdAsync(id, actor.UserId, actor.IsModerator) is { } tutorial
      ? ServiceResult<TutorialDto>.Success(200, tutorial) : ServiceResult<TutorialDto>.Failure(404, "Tutorial not found.");
  public Task<ServiceResult<object>> DeleteAsync(int id)
    => EntityDeletion.DeleteAsync(context, logger, "Tutorial", id, repository.DeleteAsync);

  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> CreateInitialRevisionAsync(TutorialCreateRevisionDto input, RevisionActor actor)
  {
    if (input.Body != null && await scores.ValidateReferencesAsync(input.Body, actor) is { } error)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(400, error);
    return await (await revisions.SubmitAsync(content, null, input, actor))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId, actor.IsModerator));
  }
  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> CreateRevisionAsync(int id, TutorialCreateRevisionDto input, RevisionActor actor)
  {
    if (await repository.GetByIdAsync(id, actor.UserId, actor.IsModerator) == null)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(404, "Tutorial not found.");
    if (input.Body != null && await scores.ValidateReferencesAsync(input.Body, actor) is { } error)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(400, error);
    return await (await revisions.SubmitAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId, actor.IsModerator));
  }
  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> UpdateRevisionAsync(int id, TutorialCreateRevisionDto input, RevisionActor actor)
  {
    if (await repository.GetRevisionSnapshotAsync(id, actor.UserId, actor.IsModerator) == null)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(404, "Private draft not found.");
    if (input.Body != null && await scores.ValidateReferencesAsync(input.Body, actor) is { } error)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(400, error);
    return await (await revisions.EditAsync(content, id, input, actor))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId, actor.IsModerator));
  }
  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> GetRevisionSnapshotAsync(int id, RevisionActor actor)
    => await repository.GetRevisionSnapshotAsync(id, actor.UserId, actor.IsModerator) is { } snapshot
      ? ServiceResult<TutorialRevisionSnapshotDto>.Success(200, snapshot)
      : ServiceResult<TutorialRevisionSnapshotDto>.Failure(404, "Revision not found.");
  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int id, RevisionActor actor)
  {
    var tutorial = await repository.GetByIdAsync(id, actor.UserId, actor.IsModerator);
    return tutorial == null ? ServiceResult<RevisionHistory>.Failure(404, "Tutorial not found.")
      : ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(tutorial.Name,
        await revisions.GetRevisionExcerptsAsync(content, parameters, id)));
  }
  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int left, int right, int id, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(left, right, id, content.EntityType,
      revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId, actor.IsModerator),
      snapshot => snapshot.TutorialId, CalculateDiff);
  private static RevisionDiffDto CalculateDiff(int id, TutorialRevisionSnapshotDto old, TutorialRevisionSnapshotDto next)
  {
    var diff = RevisionDiffDto.FromSnapshots(id, old, next);
    if (old.Name != next.Name) diff.Changes["name"] = new Change { Old = old.Name, New = next.Name };
    if (old.Body != next.Body) diff.Changes["body"] = new Change { Old = old.Body, New = next.Body };
    if (!old.Tags.Select(t => t.Id).Order().SequenceEqual(next.Tags.Select(t => t.Id).Order()))
      diff.Changes["tags"] = new Change { Old = old.Tags, New = next.Tags };
    return diff;
  }

  public async Task<ServiceResult<bool>> SetLikeAsync(int id, bool liked, RevisionActor actor)
  {
    if (actor.UserId is not int userId) return ServiceResult<bool>.Failure(401, "Sign in to continue.");
    try
    {
      await using var tx = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      if (!await repository.Visible().AnyAsync(t => t.Id == id))
        return ServiceResult<bool>.Failure(404, "Tutorial not found.");
      if (liked && !await context.Users.AnyAsync(u => u.Id == userId && u.CanVote))
        return ServiceResult<bool>.Failure(403, "Voting is not permitted.");
      if (liked)
        await context.Database.ExecuteSqlAsync($"""
          INSERT INTO tutorial_likes (tutorial_id, user_id, created_at)
          VALUES ({id}, {userId}, {DateTime.UtcNow}) ON CONFLICT DO NOTHING
          """);
      else
        await context.TutorialLikes.Where(l => l.TutorialId == id && l.UserId == userId).ExecuteDeleteAsync();
      await tx.CommitAsync();
      return ServiceResult<bool>.Success(204, true);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      return ServiceResult<bool>.Failure(409, "The tutorial changed. Try again.");
    }
  }

  public async Task<ServiceResult<bool>> SetVisibilityAsync(int id, TutorialVisibilityInput input, RevisionActor actor)
  {
    if (actor.UserId is not int actorId || !actor.IsModerator)
      return ServiceResult<bool>.Failure(403, "Only moderators can change tutorial visibility.");
    try
    {
      var tutorial = await context.Tutorials.SingleOrDefaultAsync(t => t.Id == id);
      if (tutorial == null) return ServiceResult<bool>.Failure(404, "Tutorial not found.");
      if (tutorial.RowVersion != input.RowVersion) return ServiceResult<bool>.Failure(409, "The tutorial changed. Reload before moderating.");
      ModerationService.Record(context, actorId, "Tutorial visibility", "Tutorial", id, tutorial.IsHidden, input.IsHidden);
      tutorial.IsHidden = input.IsHidden;
      await context.SaveChangesAsync();
      return ServiceResult<bool>.Success(204, true);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      return ServiceResult<bool>.Failure(409, "The tutorial changed. Reload before moderating.");
    }
  }
}
