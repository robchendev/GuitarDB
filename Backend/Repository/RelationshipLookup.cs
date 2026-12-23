using System.Linq.Expressions;
using Backend.Common.Interfaces;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Query;

namespace Backend.Repository;

internal static class RelationshipLookup
{
  public static Task<List<RelationshipOptionDto>> ReadAsync<T>(
    IQueryable<T> entries, string? name, int? id, Expression<Func<T, string>> nameSelector)
    where T : class, IHasId
  {
    var query = entries;
    if (id != null) query = query.Where(r => r.Id == id);
    return Apply(query.OrderByDescending(r => r.Id), name, nameSelector, nameSelector)
      .Take(20)
      .Select(WithText(nameSelector, (entry, text) => new RelationshipOptionDto { Id = entry.Id, Name = text }))
      .ToListAsync();
  }

  public static IQueryable<T> Apply<T>(IQueryable<T> query, string? name,
    Expression<Func<T, string>> nameSelector, Expression<Func<T, string>> searchTextSelector)
    where T : class, IHasId
  {
    var literal = string.Join(' ', (name ?? "").Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries)).ToLowerInvariant();
    var search = string.Join(' ', literal.Split(' ').Where(w => w != "-"));
    var words = search.Split(' ', StringSplitOptions.RemoveEmptyEntries).Take(5).ToArray();
    if (words.Length == 0) return query;

    foreach (var word in words)
    {
      query = query.Where(WithText(searchTextSelector, (entry, text) => text.ToLower().Contains(word)));
    }
    return query
      .OrderByDescending(WithText(nameSelector, (entry, text) => text.ToLower() == literal || text.ToLower() == search || words.Contains(text.ToLower())))
      .ThenByDescending(WithText(nameSelector, (entry, text) => words.Any(word => text.ToLower().Contains(word))))
      .ThenByDescending(entry => entry.Id);
  }

  private static Expression<Func<T, TResult>> WithText<T, TResult>(Expression<Func<T, string>> selector,
    Expression<Func<T, string, TResult>> expression)
  {
    // Inline the selector so EF can translate matching, ranking and projection to SQL.
    var body = ReplacingExpressionVisitor.Replace(
      [expression.Parameters[0], expression.Parameters[1]], [selector.Parameters[0], selector.Body], expression.Body);
    return Expression.Lambda<Func<T, TResult>>(body, selector.Parameters);
  }
}
