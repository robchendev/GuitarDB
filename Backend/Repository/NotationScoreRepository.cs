using Backend.Common;
using Backend.Data;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class NotationScoreRepository(DataContext context)
{
  public IQueryable<NotationScore> Visible(RevisionActor actor)
    => context.NotationScores.Where(score =>
      (actor.UserId != null && score.CreatedById == actor.UserId && !score.References.Any())
      || score.References.Any(reference =>
        (reference.TutorialRevision.RevisionMetadata.Status == RevisionStatus.Committed
          || (actor.UserId != null && reference.TutorialRevision.RevisionMetadata.CreatedById == actor.UserId))));

  public async Task<string?> ValidateReferencesAsync(string body, RevisionActor actor, CancellationToken ct = default,
    IReadOnlySet<Guid>? pendingIds = null)
  {
    if (TutorialMarkdown.Validate(body) is { } error) return error;
    var ids = TutorialMarkdown.NotationIds(body);
    ids.ExceptWith(pendingIds ?? new HashSet<Guid>());
    if (ids.Count == 0) return null;
    return await Visible(actor).CountAsync(score => ids.Contains(score.Id), ct) == ids.Count
      ? null : "One or more notation scores are unavailable.";
  }
}
