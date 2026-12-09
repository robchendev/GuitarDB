using System.Data;
using System.ComponentModel.DataAnnotations;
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
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class RevisionService(
  DataContext context,
  IRevisionMetadataRepository metadataRepository,
  ILogger<RevisionService> logger
) : IRevisionService
{
  public Task<ServiceResult<int>> SubmitAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, TInput input, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    => ExecuteAsync(actor, false, async userId =>
    {
      TEntity? entity = null;
      if (entityId != null)
      {
        entity = await context.Set<TEntity>().AsSplitQuery().SingleOrDefaultAsync(e => e.Id == entityId);
        if (entity == null)
          return ServiceResult<int>.Failure(400, $"{content.EntityType} ID '{entityId}' does not exist");
      }

      var parent = entityId == null ? null : await CommittedRevisions(content, entityId.Value)
        .OrderByDescending(r => r.Version).FirstOrDefaultAsync();
      if (entityId != null && parent == null)
        return ServiceResult<int>.Failure(400, $"Revision version for {content.EntityType} ID '{entityId}' does not exist");
      if (parent != null && !input.SaveAsDraft && input.BaseRevisionId is int expectedBase && parent.Id != expectedBase)
        return ServiceResult<int>.Failure(409, "The public entry changed after you opened it. Review the current version before submitting.");

      var error = ValidateInput(input, input.SaveAsDraft)
        ?? (input.SaveAsDraft ? await content.ValidateDraftAsync(input, entity) : await content.ValidateAsync(input, entity))
        ?? await content.ValidateReferencesAsync(input, userId, null);
      if (error != null)
        return ServiceResult<int>.Failure(400, error);

      if (!input.SaveAsDraft && entity != null && !content.HasChanges(entity, input))
        return ServiceResult<int>.Failure(400, $"No changes detected for {content.EntityType} ID '{entityId}'. Revision not created.");

      if (input.SaveAsDraft && entityId != null)
      {
        if (input.BaseRevisionId == null)
          return ServiceResult<int>.Failure(400, "The starting committed revision is required to save an edit draft.");
        parent = await CommittedRevisions(content, entityId.Value).SingleOrDefaultAsync(r => r.Id == input.BaseRevisionId);
        if (parent == null)
          return ServiceResult<int>.Failure(400, "The draft base must be a committed revision of the same entity.");
      }

      var metadata = new RevisionMetadata
      {
        Status = input.SaveAsDraft ? RevisionStatus.Draft : RevisionStatus.Pending,
        ParentRevisionId = parent?.Id,
        Comment = input.Comment,
        CreatedAt = DateTime.UtcNow,
        CreatedById = userId
      };
      context.RevisionMetadatas.Add(metadata);

      // Persist the shared key before constructing the snapshot.
      await context.SaveChangesAsync();
      var revision = content.CreateSnapshot(metadata.Id, entity, input);
      revision.RevisionMetadata = metadata;
      context.Set<TRevision>().Add(revision);
      if (!input.SaveAsDraft)
        return await AutoApproveAsync(content, entity, revision, userId);
      return ServiceResult<int>.Success(200, metadata.Id);
    });

  public Task<ServiceResult<int>> EditAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int revisionId, TInput input, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    => ExecuteAsync(actor, false, async userId =>
    {
      var revision = await context.Set<TRevision>().AsSplitQuery().Include(r => r.RevisionMetadata)
        .SingleOrDefaultAsync(r => r.Id == revisionId);
      if (revision == null)
        return ServiceResult<int>.Failure(400, $"Revision ID '{revisionId}' does not exist");

      var metadata = revision.RevisionMetadata;
      if (input.SubmitDraft && metadata.Status != RevisionStatus.Draft)
        return ServiceResult<int>.Failure(400, "Only a private draft can be submitted.");
      if (metadata.Status != RevisionStatus.Committed && metadata.CreatedById != userId)
        return ServiceResult<int>.Failure(400, $"Revision ID '{revisionId}' does not exist");
      if (metadata.Status != RevisionStatus.Pending && metadata.Status != RevisionStatus.Draft)
        return ServiceResult<int>.Failure(400, $"Revision ID '{revisionId}' is not pending or draft");
      if (metadata.CreatedById != userId)
        return ServiceResult<int>.Failure(403, $"User ID {userId} is not the author of Revision ID '{revisionId}'");

      if (input.RowVersion == null)
        return ServiceResult<int>.Failure(400, "RowVersion is required to edit a revision.");
      if (metadata.RowVersion != input.RowVersion.Value)
        return ServiceResult<int>.Failure(409, $"Revision ID '{revisionId}' has changed. Reload before editing.");

      var entityId = content.GetEntityId(revision);
      if (input.SubmitDraft && entityId == null && metadata.ParentRevisionId != null)
        return ServiceResult<int>.Failure(409, "The original public entry was deleted. This draft cannot be submitted as a new entry.");
      TEntity? entity = null;
      if (entityId != null)
      {
        entity = await context.Set<TEntity>().AsSplitQuery().SingleOrDefaultAsync(e => e.Id == entityId);
        if (entity == null)
          return ServiceResult<int>.Failure(400, $"{content.EntityType} ID '{entityId}' does not exist");
      }

      var savingDraft = metadata.Status == RevisionStatus.Draft && !input.SubmitDraft;
      var error = ValidateInput(input, savingDraft)
        ?? (savingDraft ? await content.ValidateDraftAsync(input, entity) : await content.ValidateAsync(input, entity))
        ?? await content.ValidateReferencesAsync(input, userId, revision);
      if (error != null)
        return ServiceResult<int>.Failure(400, error);
      if (!savingDraft && entity != null && !content.HasChanges(entity, input))
        return ServiceResult<int>.Failure(400, $"No changes detected for {content.EntityType} ID '{entityId}'. Revision not updated.");
      if (!savingDraft && !input.SubmitDraft && !content.HasChanges(revision, input) && metadata.Comment == input.Comment)
        return ServiceResult<int>.Failure(400, $"No changes detected for Revision ID '{revisionId}'. Revision not updated.");
      if (input.SubmitDraft && entityId != null)
      {
        var latest = await CommittedRevisions(content, entityId.Value).OrderByDescending(r => r.Version).FirstOrDefaultAsync();
        if (latest == null)
          return ServiceResult<int>.Failure(409, "The draft's public entry no longer exists.");
        if (metadata.ParentRevisionId != latest.Id && input.BaseRevisionId != latest.Id)
          return ServiceResult<int>.Failure(409, "The public entry changed after this draft was started. Review the latest committed revision before submitting.");
        metadata.ParentRevisionId = latest.Id;
      }
      if (savingDraft && !content.HasChanges(revision, input) && metadata.Comment == input.Comment)
        return ServiceResult<int>.Success(200, revisionId);

      content.UpdateSnapshot(revision, input);
      if (input.SubmitDraft) metadata.Status = RevisionStatus.Pending;
      metadata.Comment = input.Comment;
      StampUpdate(metadata, userId);
      // Advance xmin even when audit values are unchanged.
      context.Entry(metadata).Property(r => r.UpdatedAt).IsModified = true;
      if (!savingDraft)
        return await AutoApproveAsync(content, entity, revision, userId);
      return ServiceResult<int>.Success(200, revisionId);
    });

  public Task<ServiceResult<int>> ApproveAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, int revisionId, uint rowVersion, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    => ExecuteAsync(actor, false, async userId =>
    {
      var revision = await context.Set<TRevision>().AsSplitQuery().Include(r => r.RevisionMetadata)
        .SingleOrDefaultAsync(r => r.Id == revisionId && (actor.IsModerator || r.RevisionMetadata.CreatedById == userId));
      if (revision == null)
        return actor.IsModerator
          ? ServiceResult<int>.Failure(400, $"Revision for {content.EntityType} Revision ID '{revisionId}' does not exist, is the entity type wrong?")
          : ServiceResult<int>.Failure(403, "You can only approve your own revisions within your trusted or verified scope.");

      if (!actor.IsModerator && !await HasOwnApprovalScopeAsync(content, revision, userId))
        return ServiceResult<int>.Failure(403, "You can only approve your own revisions within your trusted or verified scope.");

      var metadata = revision.RevisionMetadata;
      if (metadata.Status != RevisionStatus.Pending)
        return ServiceResult<int>.Failure(403, $"Cannot approve Entity Revision ID '{revisionId}' because its status is not 'Pending'.");
      if (metadata.RowVersion != rowVersion)
        return ServiceResult<int>.Failure(409, $"Cannot approve Entity Revision ID '{revisionId}' because it has changed since the approved review was loaded.");
      return await CommitRevisionAsync(content, entityId, revision, userId);
    });

  public async Task<bool> CanApproveOwnRevisionAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int revisionId, RevisionActor actor)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
  {
    if (actor.UserId == null) return false;
    var revision = await context.Set<TRevision>().AsNoTracking().AsSplitQuery()
      .SingleOrDefaultAsync(r => r.Id == revisionId && r.RevisionMetadata.CreatedById == actor.UserId
        && r.RevisionMetadata.Status == RevisionStatus.Pending);
    return revision != null && await HasOwnApprovalScopeAsync(content, revision, actor.UserId.Value);
  }

  private async Task<bool> HasOwnApprovalScopeAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, TRevision revision, int userId)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
  {
    var entityId = content.GetEntityId(revision);
    var original = entityId == null ? null
      : await context.Set<TEntity>().AsSplitQuery().SingleOrDefaultAsync(e => e.Id == entityId);
    return await HasAutoApprovalScopeAsync(content, original, revision, userId);
  }

  private async Task<bool> HasAutoApprovalScopeAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, TEntity? original, TRevision revision, int userId)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    => await context.UserRoles.AnyAsync(r => r.UserId == userId && r.Role.Name == ApplicationRoles.Trusted)
      || await content.IsVerifiedAsync(userId, original, revision);

  private async Task<ServiceResult<int>> AutoApproveAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, TEntity? original, TRevision revision, int userId)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
  {
    if (!await HasAutoApprovalScopeAsync(content, original, revision, userId)
      || !await content.ReferencesReadyAsync(revision))
      return ServiceResult<int>.Success(200, revision.Id);

    var result = await CommitRevisionAsync(content, content.GetEntityId(revision), revision, userId);
    return result.IsSuccess ? ServiceResult<int>.Success(200, revision.Id) : result;
  }

  private async Task<ServiceResult<int>> CommitRevisionAsync<TEntity, TRevision, TInput>(
    IRevisionContent<TEntity, TRevision, TInput> content, int? entityId, TRevision revision, int userId)
    where TEntity : class, IHasId
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
  {
    var revisionId = revision.Id;
    var metadata = revision.RevisionMetadata;
    if (content.GetEntityId(revision) != entityId)
      return ServiceResult<int>.Failure(400, $"{content.EntityType} ID on Revision and provided {content.EntityType} ID are different.");
    if ((entityId == null) != (metadata.ParentRevisionId == null))
      return ServiceResult<int>.Failure(400, "A new entity revision must have no parent; an update revision must have a parent.");

    var error = await content.ResolveReferencesAsync(revision) ?? await content.ValidateApprovalAsync(revision);
    if (error != null)
      return ServiceResult<int>.Failure(400, error);

    TEntity entity;
    int version;
    if (entityId == null)
    {
      entity = content.CreateEntity(revision);
      context.Set<TEntity>().Add(entity);
      content.Link(revision, entity);
      version = 1;
    }
    else
    {
      var existing = await context.Set<TEntity>().AsSplitQuery().SingleOrDefaultAsync(e => e.Id == entityId);
      if (existing == null)
        return ServiceResult<int>.Failure(400, $"{content.EntityType} ID '{entityId}' does not exist");

      var committed = CommittedRevisions(content, entityId.Value);
      if (!await committed.AnyAsync(r => r.Id == metadata.ParentRevisionId))
        return ServiceResult<int>.Failure(400, "The parent must be a committed revision of the same entity.");
      var latest = await committed.OrderByDescending(r => r.Version).FirstOrDefaultAsync();
      if (latest?.Version == null || latest.Version < 1)
        return ServiceResult<int>.Failure(400, $"Revision version for {content.EntityType} ID '{entityId}' does not exist");

      entity = existing;
      content.Apply(revision, entity);
      version = checked(latest.Version.Value + 1);
      metadata.ParentRevisionId = latest.Id;

      var siblings = await EntityRevisions(content, entityId)
        .Where(r => r.Id != revisionId && r.Status == RevisionStatus.Pending)
        .ToListAsync();
      foreach (var sibling in siblings)
      {
        sibling.ParentRevisionId = revisionId;
        StampUpdate(sibling, userId);
      }
    }

    metadata.Status = RevisionStatus.Committed;
    metadata.Version = version;
    StampUpdate(metadata, userId);
    await context.SaveChangesAsync();
    return ServiceResult<int>.Success(200, entity.Id);
  }

  public Task<ServiceResult<int>> RejectAsync(int revisionId, uint rowVersion, RevisionActor actor)
    => ExecuteAsync(actor, true, async userId =>
    {
      var metadata = await context.RevisionMetadatas.SingleOrDefaultAsync(r => r.Id == revisionId);
      if (metadata == null)
        return ServiceResult<int>.Failure(404, $"Entity Revision ID '{revisionId}' not found");
      if (metadata.Status != RevisionStatus.Pending)
        return ServiceResult<int>.Failure(403, $"Cannot reject Entity Revision ID '{revisionId}' because its status is not 'Pending'.");
      if (metadata.RowVersion != rowVersion)
        return ServiceResult<int>.Failure(409, $"Cannot reject Entity Revision ID '{revisionId}' because it has changed since the reviewed version was loaded.");

      metadata.Status = RevisionStatus.Rejected;
      StampUpdate(metadata, userId);
      return ServiceResult<int>.Success(200, revisionId);
    });

  public Task<PagedList<RevisionMetadataExcerptDto>> GetRevisionExcerptsAsync(
    IRevisionIdentitySource source, RevisionParams parameters, int? entityId, RevisionActor actor)
  {
    var query = EntityRevisions(source, entityId).Where(r => r.Status != RevisionStatus.Draft);

    if (entityId == null)
      query = query.Where(r => r.Status == RevisionStatus.Pending);
    else if (!actor.IsModerator || parameters.CommittedOnly == true)
      query = query.Where(r => r.Status == RevisionStatus.Committed);

    var excerpts = query.OrderByDescending(r => r.Id).Select(r => new RevisionMetadataExcerptDto
    {
      Id = r.Id,
      Comment = r.Comment,
      Status = r.Status.ToString(),
      Version = r.Version,
      ParentRevisionId = r.ParentRevisionId,
      CreatedAt = r.CreatedAt,
      UpdatedAt = r.UpdatedAt,
      CreatedBy = r.CreatedBy == null ? null : r.CreatedBy.UserName
    });
    return PagedList<RevisionMetadataExcerptDto>.CreateAsync(excerpts, parameters.Page, parameters.PageSize);
  }

  public async Task<ServiceResult<RevisionMetadataDto>> GetRevisionMetadataAsync(int id, RevisionActor actor)
  {
    var revision = await metadataRepository.GetRevisionMetadataAsync(id, actor.UserId);
    return revision == null
      ? ServiceResult<RevisionMetadataDto>.Failure(404, $"Revision ID '{id}' not found.")
      : ServiceResult<RevisionMetadataDto>.Success(200, revision);
  }

  public async Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetUserRevisionMetadatasAsync(
    int userId, UserRevisionParams parameters, RevisionActor actor)
  {
    if (actor.UserId == null)
      return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(401, "Authentication is required.");
    if (!actor.IsModerator && userId != actor.UserId)
      return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(403, $"User with ID {actor.UserId} is not allowed to access non-committed revisions of user {userId}");

    List<RevisionStatus> statuses = [];
    if (!string.IsNullOrWhiteSpace(parameters.Status))
    {
      foreach (var status in parameters.Status.Split(',', StringSplitOptions.RemoveEmptyEntries))
      {
        if (!Enum.TryParse<RevisionStatus>(status, out var parsed) || !Enum.IsDefined(parsed))
          return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(400, $"{status} is not a valid Revision Status");
        statuses.Add(parsed);
      }
    }

    var revisions = await metadataRepository.GetUserRevisionMetadatasAsync(parameters, userId, statuses, actor.UserId == userId);
    return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Success(200, revisions);
  }

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetPendingRevisionMetadatasAsync(PendingRevisionParams parameters)
    => metadataRepository.GetPendingRevisionMetadatasAsync(parameters);

  public async Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetApprovedRevisionMetadatasAsync(
    RevisionParams parameters, RevisionActor actor)
  {
    if (actor.UserId == null)
      return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(401, "Authentication is required.");
    if (!actor.IsModerator)
      return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(403, "Only moderators can view their approvals.");

    return ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Success(200,
      await metadataRepository.GetApprovedRevisionMetadatasAsync(parameters, actor.UserId.Value));
  }

  public Task<PagedList<RevisionMetadataWithEntityIdentifierDto>> GetCommittedRevisionMetadatasAsync(RevisionParams parameters, int userId)
    => metadataRepository.GetCommittedRevisionMetadatasAsync(parameters, userId);

  public async Task<ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>> GetDraftsAsync(RevisionParams parameters, RevisionActor actor)
    => actor.UserId == null
      ? ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Failure(401, "Authentication is required.")
      : ServiceResult<PagedList<RevisionMetadataWithEntityIdentifierDto>>.Success(200, await metadataRepository.GetDraftsAsync(parameters, actor.UserId.Value));

  public Task<ServiceResult<int>> DiscardDraftAsync(int id, uint rowVersion, RevisionActor actor)
    => ExecuteAsync(actor, false, async userId =>
    {
      var metadata = await context.RevisionMetadatas.SingleOrDefaultAsync(r => r.Id == id && r.CreatedById == userId && r.Status == RevisionStatus.Draft);
      if (metadata == null) return ServiceResult<int>.Failure(404, "Draft not found.");
      if (metadata.RowVersion != rowVersion)
        return ServiceResult<int>.Failure(409, "The draft changed. Reload before discarding it.");
      context.RevisionMetadatas.Remove(metadata);
      return ServiceResult<int>.Success(200, id);
    });

  private static string? ValidateInput(BaseRevisionDto input, bool draft)
  {
    var errors = new List<ValidationResult>();
    if (!Validator.TryValidateObject(input, new ValidationContext(input), errors, true))
      return string.Join(" ", errors.Select(e => e.ErrorMessage));
    return !draft && string.IsNullOrWhiteSpace(input.Comment) ? "Comment is required." : null;
  }

  private IQueryable<RevisionMetadata> CommittedRevisions(IRevisionIdentitySource source, int entityId)
    => EntityRevisions(source, entityId)
      .Where(r => r.Status == RevisionStatus.Committed && r.Version != null);

  private IQueryable<RevisionMetadata> EntityRevisions(IRevisionIdentitySource source, int? entityId)
    => from identity in source.Identities
       join metadata in context.RevisionMetadatas on identity.RevisionId equals metadata.Id
       where identity.EntityId == entityId
       select metadata;

  private static void StampUpdate(RevisionMetadata metadata, int actorId)
  {
    metadata.UpdatedAt = DateTime.UtcNow;
    metadata.UpdatedById = actorId;
  }

  private async Task<ServiceResult<int>> ExecuteAsync(
    RevisionActor actor, bool requireModerator, Func<int, Task<ServiceResult<int>>> command)
  {
    if (actor.UserId == null)
      return ServiceResult<int>.Failure(401, "Authentication is required.");
    if (requireModerator && !actor.IsModerator)
      return ServiceResult<int>.Failure(403, "Only moderators can approve or reject revisions.");

    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      var result = await command(actor.UserId.Value);
      if (!result.IsSuccess)
        return result;

      if (context.ChangeTracker.HasChanges())
        await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return result;
    }
    catch (DbUpdateConcurrencyException ex)
    {
      logger.LogWarning(ex, "Revision command conflicted with a concurrent update.");
      return ServiceResult<int>.Failure(409, "The revision changed during this operation. Reload it before trying again.");
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Revision command conflicted with catalog or revision data.");
      return Conflict();
    }
  }

  private static ServiceResult<int> Conflict()
    => ServiceResult<int>.Failure(409, "Catalog or revision data changed or conflicts with this operation. Reload it before trying again.");
}
