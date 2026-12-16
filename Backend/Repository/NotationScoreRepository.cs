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
          || (actor.UserId != null && reference.TutorialRevision.RevisionMetadata.CreatedById == actor.UserId))
        && (reference.TutorialRevision.Tutorial == null
          || !reference.TutorialRevision.Tutorial.IsHidden || actor.IsModerator)));

  public async Task<string?> ValidateReferencesAsync(string body, RevisionActor actor, CancellationToken ct = default)
  {
    if (body.Length > 100_000) return "Body must contain between 1 and 100000 characters.";
    if (TutorialMarkdown.Validate(body) is { } error) return error;
    var ids = TutorialMarkdown.NotationIds(body);
    if (ids.Count == 0) return null;
    return await Visible(actor).CountAsync(score => ids.Contains(score.Id), ct) == ids.Count
      ? null : "One or more notation scores are unavailable.";
  }
}
