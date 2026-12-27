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
  where TEntity : class, IRevisableEntity
  where TRevision : class, IRevisionEntity
  where TInput : BaseRevisionDto
{
  int? GetEntityId(TRevision revision);
  Task<string?> ValidateAsync(TInput input, TEntity? entity);
  Task<string?> ValidateAsync(TInput input, TEntity? entity, bool isHistoricalRevision) => ValidateAsync(input, entity);
  Task<string?> ValidateDraftAsync(TInput input, TEntity? entity) => ValidateAsync(input, entity);
  Task<string?> ValidateCommitAsync(TRevision revision);
  Task<string?> ValidateCommittedEditAsync(TRevision revision, TInput input) => Task.FromResult<string?>(null);
  bool HasChanges(TEntity entity, TInput input);
  bool HasChanges(TRevision revision, TInput input);
  TRevision CreateSnapshot(int metadataId, TEntity? entity, TInput input);
  void UpdateSnapshot(TRevision revision, TInput input);
  TRevision MapSnapshot(TRevision revision, TInput input)
  {
    UpdateSnapshot(revision, input);
    return revision;
  }
  TEntity CreateEntity(TRevision revision);
  void Apply(TRevision revision, TEntity entity);
  void Link(TRevision revision, TEntity entity);
}
