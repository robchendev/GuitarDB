using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

internal static class RelationshipLookup
{
  public static Task<List<RelationshipOptionDto>> ReadAsync(
    IQueryable<RelationshipOptionDto> entries, string? name, int? id)
  {
    var query = entries;
    if (id != null) query = query.Where(r => r.Id == id);
    if (!string.IsNullOrWhiteSpace(name))
    {
      var normalized = string.Join(' ', name.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries))
        .ToLowerInvariant();
      query = query.Where(r => r.Name.ToLower().Contains(normalized));
    }
    return query.OrderByDescending(r => r.Id).Take(20).ToListAsync();
  }
}
