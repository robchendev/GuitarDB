using Backend.Common;
using Backend.Common.Interfaces;
using Backend.DTOs.Abstract;
using Backend.Entities.Abstract;

namespace Backend.Interfaces.Services;

public interface IRevisionIdentitySource
{
  string EntityType { get; }
  IQueryable<RevisionIdentity> Identities { get; }
}

public interface IRevisionContent<TEntity, TRevision, in TInput> : IRevisionIdentitySource
  where TEntity : class, IHasId
  where TRevision : class, IRevisionEntity
  where TInput : BaseRevisionDto
{
  int? GetEntityId(TRevision revision);
  Task<string?> ValidateAsync(TInput input, TEntity? entity);
  Task<string?> ValidateDraftAsync(TInput input, TEntity? entity) => ValidateAsync(input, entity);
  Task<string?> ValidateApprovalAsync(TRevision revision);
  Task<string?> ValidateReferencesAsync(TInput input, int authorId, TRevision? existing) => Task.FromResult<string?>(null);
  Task<string?> ResolveReferencesAsync(TRevision revision) => Task.FromResult<string?>(null);
  Task<bool> ReferencesReadyAsync(TRevision revision) => Task.FromResult(true);
  Task<bool> IsVerifiedAsync(int userId, TEntity? original, TRevision proposal) => Task.FromResult(false);
  bool HasChanges(TEntity entity, TInput input);
  bool HasChanges(TRevision revision, TInput input);
  TRevision CreateSnapshot(int metadataId, TEntity? entity, TInput input);
  void UpdateSnapshot(TRevision revision, TInput input);
  TEntity CreateEntity(TRevision revision);
  void Apply(TRevision revision, TEntity entity);
  void Link(TRevision revision, TEntity entity);
}
