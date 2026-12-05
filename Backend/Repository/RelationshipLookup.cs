using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

internal static class RelationshipLookup
{
  public static Task<List<RelationshipOptionDto>> ReadAsync(
    IQueryable<RelationshipOptionDto> entries, IQueryable<RelationshipOptionDto> pending,
    string? name, int? id, int? revisionId)
  {
    var query = entries.Concat(pending);
    if (id != null) query = query.Where(r => r.Id == id);
    if (revisionId != null) query = query.Where(r => r.RevisionId == revisionId);
    if (!string.IsNullOrWhiteSpace(name))
    {
      var normalized = name.Trim().ToLowerInvariant();
      query = query.Where(r => r.Name.ToLower().Contains(normalized) || r.Brand != null && r.Brand.ToLower().Contains(normalized));
    }
    return query.OrderBy(r => r.RevisionId == null).ThenByDescending(r => r.RevisionId)
      .ThenByDescending(r => r.Id).Take(20).ToListAsync();
  }
}
