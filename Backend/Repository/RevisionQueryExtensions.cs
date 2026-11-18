using Backend.Entities.Abstract;
using Backend.Enums;

namespace Backend.Repository;

internal static class RevisionQueryExtensions
{
  public static IQueryable<TRevision> VisibleTo<TRevision>(
    this IQueryable<TRevision> revisions, bool isModerator, int? userId)
    where TRevision : class, IRevisionEntity
    => revisions.Where(r => (isModerator && r.RevisionMetadata.Status != RevisionStatus.Draft) || r.RevisionMetadata.Status == RevisionStatus.Committed
      || (userId != null && r.RevisionMetadata.CreatedById == userId));
}
