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
  IRevisionContent<Tutorial, TutorialRevision, TutorialCreateRevisionDto> content,
  ILogger<TutorialService> logger)
{
  public async Task<ServiceResult<PagedList<TutorialDto>>> GetAllAsync(TutorialSearchParams parameters, RevisionActor actor)
  {
    if (parameters.Filters is { } filters)
    {
      var ids = filters.Conditions().Where(condition => condition.Field == "tagId")
        .Select(condition => condition.Value.GetInt32()).ToArray();
      if (ids.Length > 0 && await context.TutorialTags.AnyAsync(tag => tag.IsGroupOnly && ids.Contains(tag.Id)))
        return ServiceResult<PagedList<TutorialDto>>.Failure(400, "Tag groups cannot be used as tutorial filters.");
    }
    return ServiceResult<PagedList<TutorialDto>>.Success(200,
      await repository.GetAllAsync(parameters, actor.UserId));
  }

  public async Task<ServiceResult<TutorialDto>> GetByIdAsync(int id, RevisionActor actor)
    => await repository.GetByIdAsync(id, actor.UserId) is { } tutorial
      ? ServiceResult<TutorialDto>.Success(200, tutorial) : ServiceResult<TutorialDto>.Failure(404, "Tutorial not found.");
  public Task<ServiceResult<object>> DeleteAsync(int id)
    => EntityDeletion.DeleteAsync(context, logger, "Tutorial", id, repository.DeleteAsync);

  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> CreateInitialRevisionAsync(TutorialCreateRevisionDto input, RevisionActor actor,
    CancellationToken ct = default)
    => await (await revisions.SubmitAsync(content, null, input, actor, ct))
      .LoadAsync(id => repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor));
  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> CreateRevisionAsync(int id, TutorialCreateRevisionDto input, RevisionActor actor,
    CancellationToken ct = default)
  {
    if (await repository.GetByIdAsync(id, actor.UserId) == null)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(404, "Tutorial not found.");
    return await (await revisions.SubmitAsync(content, id, input, actor, ct))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));
  }
  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> UpdateRevisionAsync(int id, TutorialCreateRevisionDto input, RevisionActor actor,
    CancellationToken ct = default)
  {
    if (await repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor) == null)
      return ServiceResult<TutorialRevisionSnapshotDto>.Failure(404, "Private draft not found.");
    return await (await revisions.EditAsync(content, id, input, actor, ct))
      .LoadAsync(revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor));
  }
  public async Task<ServiceResult<TutorialRevisionSnapshotDto>> GetRevisionSnapshotAsync(int id, RevisionActor actor)
    => await repository.GetRevisionSnapshotAsync(id, actor.UserId).ForViewerAsync(actor) is { } snapshot
      ? ServiceResult<TutorialRevisionSnapshotDto>.Success(200, snapshot)
      : ServiceResult<TutorialRevisionSnapshotDto>.Failure(404, "Revision not found.");
  public async Task<ServiceResult<RevisionHistory>> GetRevisionExcerptsAsync(RevisionParams parameters, int id, RevisionActor actor)
  {
    var tutorial = await repository.GetByIdAsync(id, actor.UserId);
    return tutorial == null ? ServiceResult<RevisionHistory>.Failure(404, "Tutorial not found.")
      : ServiceResult<RevisionHistory>.Success(200, new RevisionHistory(tutorial.Name,
        await revisions.GetRevisionExcerptsAsync(content, parameters, id)));
  }
  public Task<ServiceResult<RevisionDiffDto>> GetRevisionDiffAsync(int left, int right, int id, RevisionActor actor)
    => RevisionDiffReader.ReadAsync(left, right, id, content.EntityType,
      revisionId => repository.GetRevisionSnapshotAsync(revisionId, actor.UserId).ForViewerAsync(actor),
      snapshot => snapshot.TutorialId, CalculateDiff);
  private static RevisionDiffDto CalculateDiff(int id, TutorialRevisionSnapshotDto old, TutorialRevisionSnapshotDto next)
  {
    var diff = RevisionDiffDto.FromSnapshots(id, old, next);
    if (old.Name != next.Name) diff.Changes["name"] = new Change { Old = old.Name, New = next.Name };
    if (GzipText.Decompress(old.Body) != GzipText.Decompress(next.Body))
      diff.Changes["body"] = new Change { Old = old.Body, New = next.Body };
    if (!old.Tags.Select(t => t.Id).Order().SequenceEqual(next.Tags.Select(t => t.Id).Order()))
      diff.Changes["tags"] = new Change { Old = old.Tags, New = next.Tags };
    if (!old.Prerequisites.Select(t => t.Id).Order().SequenceEqual(next.Prerequisites.Select(t => t.Id).Order()))
      diff.Changes["prerequisites"] = new Change { Old = old.Prerequisites, New = next.Prerequisites };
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
        await EntityUpsert.AddAsync(context, context.TutorialLikes.Where(like => like.TutorialId == id && like.UserId == userId),
          new TutorialLike { TutorialId = id, UserId = userId, CreatedAt = DateTime.UtcNow }, "pk_tutorial_likes", default);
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
}
