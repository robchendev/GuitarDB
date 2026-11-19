using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services.RevisionContent;

internal sealed class PendingTarget
{
  public int RevisionId { get; init; }
  public int? EntityId { get; init; }
  public int? ParentRevisionId { get; init; }
  public int? AuthorId { get; init; }
  public RevisionStatus Status { get; init; }
}

internal static class PendingReferences
{
  public static async Task<string?> ValidateAsync(
    IQueryable<PendingTarget> query, int[] ids, IEnumerable<int> retained, int authorId)
  {
    if (ids.Length == 0) return null;
    if (ids.Any(id => id <= 0) || ids.Distinct().Count() != ids.Length)
      return "Pending revision IDs must be positive and unique.";
    var existing = retained.ToHashSet();
    var targets = await query.Where(r => ids.Contains(r.RevisionId)).ToListAsync();
    return targets.Count != ids.Length || targets.Any(r => r.AuthorId != authorId || r.ParentRevisionId != null
      || r.Status == RevisionStatus.Draft
      || (!existing.Contains(r.RevisionId) && r.Status != RevisionStatus.Pending
        && !(r.Status == RevisionStatus.Committed && r.EntityId != null)))
      ? "Only your own submitted initial creations can be selected as pending references."
      : null;
  }

  public static string? ApprovalError(IEnumerable<PendingTarget> targets, string type)
  {
    var blocked = targets.FirstOrDefault(r => r.Status != RevisionStatus.Committed || r.EntityId == null);
    return blocked == null ? null
      : $"{type} revision r{blocked.RevisionId} is {(blocked.Status == RevisionStatus.Committed ? "no longer public" : blocked.Status.ToString().ToLowerInvariant())}. Resolve this dependency before approval.";
  }
}
