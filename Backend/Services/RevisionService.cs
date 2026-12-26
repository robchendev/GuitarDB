using System.ComponentModel.DataAnnotations;
using System.Data;
using Backend.Common;
using Backend.Common.Interfaces;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.DTOs.Abstract;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Backend.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;

namespace Backend.Services;

public class RevisionService(DataContext context, IRevisionMetadataRepository metadataRepository, ILogger<RevisionService> logger,
  TimeProvider time, IOptions<ApiRateLimitOptions> rateLimits)
  : IRevisionService
{
  public Task<ServiceResult<int>> SubmitAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, TInput input, RevisionActor actor,
    CancellationToken ct = default)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    => ExecuteAsync(actor, async userId =>
    {
      var entity = entityId == null ? null : await context.Set<TEntity>().AsSplitQuery().SingleOrDefaultAsync(e => e.Id == entityId);
      if (entityId != null && entity == null) return ServiceResult<int>.Failure(404, $"{content.EntityType} not found.");
      var parent = entityId == null ? null : await LatestAsync(content, entityId.Value);
      if (entityId != null && parent == null) return ServiceResult<int>.Failure(409, "The public entry has no committed revision.");
      if (!input.SaveAsDraft && parent != null && input.BaseRevisionId is int expected && expected != parent.Id)
        return ServiceResult<int>.Failure(409, "The public entry changed. Review the current version before submitting.");
      if (input.SaveAsDraft && entityId != null)
      {
        parent = await EntityRevisions(content, entityId.Value).SingleOrDefaultAsync(r =>
          r.Id == input.BaseRevisionId && r.Status == RevisionStatus.Committed);
        if (parent == null) return ServiceResult<int>.Failure(400, "The starting committed revision is required to save an edit draft.");
      }
      var error = ValidateInput(input, input.SaveAsDraft)
        ?? (input.SaveAsDraft ? await content.ValidateDraftAsync(input, entity) : await content.ValidateAsync(input, entity));
      if (error != null) return ServiceResult<int>.Failure(400, error);
      if (!input.SaveAsDraft && await PublicationErrorAsync(userId, entity) is { } permissionError)
        return ServiceResult<int>.Failure(403, permissionError);
      if (!input.SaveAsDraft && entity != null && !content.HasChanges(entity, input))
        return ServiceResult<int>.Failure(400, "No changes detected. Revision not created.");

      var metadata = new RevisionMetadata
      {
        Status = RevisionStatus.Draft,
        ParentRevisionId = parent?.Id,
        CreatedById = userId,
        CreatedAt = time.GetUtcNow().UtcDateTime,
        Comment = input.Comment
      };
      context.RevisionMetadatas.Add(metadata);
      // Typed snapshots require the shared, positive database-generated key.
      await context.SaveChangesAsync();
      var revision = content.CreateSnapshot(metadata.Id, entity, input);
      revision.RevisionMetadata = metadata;
      context.Set<TRevision>().Add(revision);
      if (!input.SaveAsDraft)
        return await CommitAsync(content, entity, parent, revision, userId);
      return ServiceResult<int>.Success(200, metadata.Id);
    }, ct);

  public Task<ServiceResult<int>> EditAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int revisionId, TInput input, RevisionActor actor,
    CancellationToken ct = default)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    => ExecuteAsync(actor, async userId =>
    {
      var revision = await context.Set<TRevision>().AsSplitQuery().Include(r => r.RevisionMetadata)
        .SingleOrDefaultAsync(r => r.Id == revisionId && (r.RevisionMetadata.Status == RevisionStatus.Committed
          || (r.RevisionMetadata.CreatedById == userId && r.RevisionMetadata.Status == RevisionStatus.Draft)));
      if (revision == null) return ServiceResult<int>.Failure(404, "Private draft not found.");
      var metadata = revision.RevisionMetadata;
      var committed = metadata.Status == RevisionStatus.Committed;
      if (committed)
      {
        if (!await context.UserRoles.AnyAsync(r => r.UserId == userId
          && (r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator)))
          return ServiceResult<int>.Failure(404, "Private draft not found.");
        if (input.SubmitDraft)
          return ServiceResult<int>.Failure(400, "A committed revision cannot be submitted again.");
        if (!await context.Users.AnyAsync(u => u.Id == userId && u.CanEdit))
          return ServiceResult<int>.Failure(403, "Editing is not permitted.");
      }
      if (input.RowVersion == null)
        return ServiceResult<int>.Failure(400, "RowVersion is required to edit a revision.");
      if (input.RowVersion != metadata.RowVersion)
        return ServiceResult<int>.Failure(409, "The revision changed. Reload before editing.");
      var entityId = content.GetEntityId(revision);
      if (input.SubmitDraft && entityId == null && metadata.ParentRevisionId != null)
        return ServiceResult<int>.Failure(409, "The original public entry was deleted.");
      var entity = entityId == null ? null : await context.Set<TEntity>().AsSplitQuery().SingleOrDefaultAsync(e => e.Id == entityId);
      if (entityId != null && entity == null) return ServiceResult<int>.Failure(409, "The original public entry was deleted.");
      var isCurrentRevision = committed && entity != null && (await LatestAsync(content, entity.Id))?.Id == revisionId;
      var isHistoricalRevision = committed && !isCurrentRevision;
      var error = ValidateInput(input, !committed && !input.SubmitDraft)
        ?? (committed ? await content.ValidateCommittedEditAsync(revision, input) : null)
        ?? (committed ? await content.ValidateAsync(input, entity, isHistoricalRevision)
          : input.SubmitDraft ? await content.ValidateAsync(input, entity) : await content.ValidateDraftAsync(input, entity));
      RevisionMetadata? parent = null;
      if (input.SubmitDraft)
      {
        if (error != null) return ServiceResult<int>.Failure(400, error);
        if (await PublicationErrorAsync(userId, entity) is { } permissionError)
          return ServiceResult<int>.Failure(403, permissionError);
        if (entityId != null)
        {
          parent = await LatestAsync(content, entityId.Value);
          if (parent == null || (metadata.ParentRevisionId != parent.Id && input.BaseRevisionId != parent.Id))
            return ServiceResult<int>.Failure(409, "The public entry changed. Review the latest revision before submitting.");
          if (entity != null && !content.HasChanges(entity, input))
            return ServiceResult<int>.Failure(400, "No changes detected. Revision not submitted.");
          metadata.ParentRevisionId = parent.Id;
        }
      }
      if (error != null) return ServiceResult<int>.Failure(400, error);
      var before = new { metadata.RowVersion, metadata.UpdatedAt, metadata.UpdatedById };
      var contentChanged = content.HasChanges(revision, input);
      var effectiveRevision = content.MapSnapshot(revision, input);
      if (!ReferenceEquals(effectiveRevision, revision))
      {
        context.Set<TRevision>().Remove(revision);
        await context.SaveChangesAsync(ct);
        effectiveRevision.RevisionMetadata = metadata;
        context.Set<TRevision>().Add(effectiveRevision);
        revision = effectiveRevision;
      }
      metadata.Comment = input.Comment;
      StampUpdate(metadata, userId);
      context.Entry(metadata).Property(r => r.UpdatedAt).IsModified = true;
      if (committed)
      {
        if (contentChanged && isCurrentRevision && entity != null)
          content.Apply(revision, entity);
        ModerationService.Record(context, userId, "Revision edit", "Revision", revisionId, before,
          new { metadata.Comment, metadata.UpdatedAt, metadata.UpdatedById });
      }
      return input.SubmitDraft
        ? await CommitAsync(content, entity, parent, revision, userId)
        : ServiceResult<int>.Success(200, revisionId);
    }, ct);

  private async Task<string?> PublicationErrorAsync<TEntity>(int userId, TEntity? entity)
    where TEntity : class, IRevisableEntity
  {
    var access = await context.Users.Where(u => u.Id == userId).Select(u => new
    {
      u.CanEdit,
      Moderator = u.UserRoles.Any(r => r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator)
    }).SingleOrDefaultAsync();
    if (access == null || !access.CanEdit) return "Editing is not permitted.";
    if (access.Moderator) return null;
    if (entity?.IsLocked == true) return "This entry is locked. Only moderators can publish changes.";
    return await context.ModerationSettings.AnyAsync(s => s.EditingPaused)
      ? "Contributor entity editing is temporarily paused." : null;
  }

  private async Task<ServiceResult<int>> CommitAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, TEntity? entity, RevisionMetadata? parent, TRevision revision, int userId)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
  {
    var error = await content.ValidateCommitAsync(revision);
    if (error != null) return ServiceResult<int>.Failure(400, error);
    if (await PublicationRetryAfterAsync(userId) is { } retryAfter)
      return ServiceResult<int>.Failure(StatusCodes.Status429TooManyRequests, ApiRateLimits.RejectionMessage, retryAfter);
    if (entity == null)
    {
      entity = content.CreateEntity(revision);
      context.Set<TEntity>().Add(entity);
      content.Link(revision, entity);
    }
    else content.Apply(revision, entity);
    var metadata = revision.RevisionMetadata;
    metadata.Status = RevisionStatus.Committed;
    metadata.Version = checked((parent?.Version ?? 0) + 1);
    StampUpdate(metadata, userId);
    await context.SaveChangesAsync();
    return ServiceResult<int>.Success(200, revision.Id);
  }

  private async Task<TimeSpan?> PublicationRetryAfterAsync(int userId)
  {
    var now = time.GetUtcNow().UtcDateTime;
    var limits = rateLimits.Value.RevisionPublications;
    RateLimitWindow[] windows = [limits.ShortWindow, limits.LongWindow];
    var publications = await metadataRepository.GetRecentPublicationTimesAsync(userId,
      now - windows.Max(window => window.Window), windows.Max(window => window.Value));
    TimeSpan? retryAfter = null;
    foreach (var window in windows)
    {
      if (publications.Count < window.Value) continue;
      var remaining = publications[window.Value - 1] + window.Window - now;
      if (remaining > TimeSpan.Zero && (retryAfter == null || remaining > retryAfter))
        retryAfter = remaining;
    }
    return retryAfter;
  }

  public Task<PagedList<RevisionMetadataExcerptDto>> GetRevisionExcerptsAsync(
    IRevisionIdentitySource source, RevisionParams parameters, int entityId)
    => PagedList<RevisionMetadataExcerptDto>.CreateAsync(EntityRevisions(source, entityId)
      .Where(r => r.Status == RevisionStatus.Committed).OrderByDescending(r => r.Id)
      .Select(r => new RevisionMetadataExcerptDto
      {
        Id = r.Id,
        Comment = r.Comment,
        Status = r.Status.ToString(),
        Version = r.Version,
        ParentRevisionId = r.ParentRevisionId,
        IsModerated = r.UpdatedById.HasValue && r.UpdatedById != r.CreatedById,
        CreatedAt = r.CreatedAt,
        UpdatedAt = r.UpdatedAt,
        CreatedBy = r.CreatedBy == null ? null : r.CreatedBy.UserName
      }), parameters.Page, parameters.PageSize);

  public async Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetUserRevisionMetadatasAsync(
    int userId, UserRevisionParams parameters, RevisionActor actor)
  {
    if (actor.UserId == null) return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(401, "Sign in to continue.");
    if (actor.UserId != userId && !actor.IsModerator)
      return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(403, "You cannot access another user's private revisions.");
    List<RevisionStatus> statuses = [];
    foreach (var value in (parameters.Status ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries))
    {
      if (!Enum.TryParse<RevisionStatus>(value, out var status) || !Enum.IsDefined(status))
        return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(400, "Invalid revision status.");
      statuses.Add(status);
    }
    return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Success(200,
      await metadataRepository.GetUserRevisionMetadatasAsync(parameters, userId, statuses, actor, actor.UserId == userId));
  }

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(
    RevisionParams parameters, int userId, RevisionActor actor)
    => metadataRepository.GetCommittedRevisionMetadatasAsync(parameters, userId, actor);

  public async Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetDraftsAsync(RevisionParams parameters, RevisionActor actor)
    => actor.UserId is int id
      ? ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Success(200, await metadataRepository.GetDraftsAsync(parameters, id, actor))
      : ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(401, "Sign in to continue.");

  public Task<ServiceResult<int>> DiscardDraftAsync(int id, uint rowVersion, RevisionActor actor)
    => ExecuteAsync(actor, async userId =>
    {
      var draft = await context.RevisionMetadatas.SingleOrDefaultAsync(r => r.Id == id && r.CreatedById == userId && r.Status == RevisionStatus.Draft);
      if (draft == null) return ServiceResult<int>.Failure(404, "Draft not found.");
      if (draft.RowVersion != rowVersion) return ServiceResult<int>.Failure(409, "The draft changed. Reload before discarding.");
      context.Remove(draft);
      return ServiceResult<int>.Success(200, id);
    });

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetRecentChangesAsync(RevisionParams parameters, RevisionActor actor)
    => metadataRepository.GetRecentChangesAsync(parameters, actor);

  private Task<RevisionMetadata?> LatestAsync(IRevisionIdentitySource source, int entityId)
    => EntityRevisions(source, entityId).Where(r => r.Status == RevisionStatus.Committed)
      .OrderByDescending(r => r.Version).FirstOrDefaultAsync();

  private IQueryable<RevisionMetadata> EntityRevisions(IRevisionIdentitySource source, int entityId)
    => from identity in source.Identities
       join metadata in context.RevisionMetadatas on identity.RevisionId equals metadata.Id
       where identity.EntityId == entityId
       select metadata;

  private static string? ValidateInput(BaseRevisionDto input, bool draft)
  {
    var errors = new List<ValidationResult>();
    if (!Validator.TryValidateObject(input, new ValidationContext(input), errors, true))
      return string.Join(" ", errors.Select(e => e.ErrorMessage));
    return !draft && string.IsNullOrWhiteSpace(input.Comment) ? "Comment is required." : null;
  }

  private void StampUpdate(RevisionMetadata metadata, int actorId)
  {
    metadata.UpdatedAt = time.GetUtcNow().UtcDateTime;
    metadata.UpdatedById = actorId;
  }

  private async Task<ServiceResult<int>> ExecuteAsync(RevisionActor actor, Func<int, Task<ServiceResult<int>>> work,
    CancellationToken ct = default)
  {
    if (actor.UserId == null) return ServiceResult<int>.Failure(401, "Sign in to continue.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);
      var result = await work(actor.UserId.Value);
      if (!result.IsSuccess) return result;
      if (context.ChangeTracker.HasChanges()) await context.SaveChangesAsync(ct);
      ct.ThrowIfCancellationRequested();
      await transaction.CommitAsync(ct);
      return result;
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Revision command conflicted with related data.");
      return ServiceResult<int>.Failure(409, "Entity or revision data changed. Reload before trying again.");
    }
  }
}
