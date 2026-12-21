using System.Linq.Expressions;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class TutorialRepository(DataContext context)
{
  public IQueryable<Tutorial> Visible()
    => context.Tutorials.Where(t => t.Revisions.Any(r => r.RevisionMetadata.Status == RevisionStatus.Committed));

  private static IQueryable<TutorialDto> Project(IQueryable<Tutorial> query, int? userId)
    => query.Select(t => new TutorialDto
    {
      Id = t.Id,
      Name = t.Name,
      Body = t.Body,
      BaseRevisionId = t.Revisions.Where(r => r.RevisionMetadata.Status == RevisionStatus.Committed)
        .OrderByDescending(r => r.RevisionMetadata.Version).Select(r => (int?)r.Id).FirstOrDefault(),
      Tags = t.Tags.OrderBy(tag => tag.Name).ThenBy(tag => tag.Id).Select(tag => new TutorialTagDto(tag.Id, tag.Name, tag.ParentId, tag.IsGroupOnly)).ToList(),
      Prerequisites = t.Prerequisites.OrderBy(p => p.Prerequisite.Name).ThenBy(p => p.PrerequisiteId)
        .Select(p => new TutorialLinkDto(p.PrerequisiteId, p.Prerequisite.Name)).ToList(),
      CreatedAt = t.CreatedAt,
      CreatedById = t.CreatedById,
      CreatedBy = t.CreatedBy == null ? null : t.CreatedBy.UserName,
      LikeCount = t.Likes.Count(like => !like.User.ExcludeVotes),
      IsLiked = t.Likes.Any(like => like.UserId == userId),
      SourceUrl = t.SourceUrl,
      SourceRevision = t.SourceRevision
    });

  public async Task<TutorialDto?> GetByIdAsync(int id, int? userId)
  {
    var tutorial = await Project(Visible().Where(t => t.Id == id), userId).SingleOrDefaultAsync();
    if (tutorial != null)
      tutorial.ContinueLearning = await Visible().Where(t => t.Prerequisites.Any(p => p.PrerequisiteId == id))
        .OrderBy(t => t.Name).ThenBy(t => t.Id).Select(t => new TutorialLinkDto(t.Id, t.Name)).ToListAsync();
    return tutorial;
  }

  public async Task<PagedList<TutorialDto>> GetAllAsync(TutorialSearchParams parameters, int? userId)
  {
    var query = Visible();
    if (parameters.Id is int id) query = query.Where(t => t.Id == id);
    if (!string.IsNullOrWhiteSpace(parameters.Name))
    {
      var name = parameters.Name.ToLowerInvariant();
      query = query.Where(t => t.Name.ToLower().Contains(name));
    }
    if (parameters.Filters is { } group && BuildPredicate(group) is { } predicate)
    {
      query = query.Where(predicate);
    }
    var since = parameters.Sort switch
    {
      "likes24h" => DateTime.UtcNow.AddHours(-24),
      "likes7d" => DateTime.UtcNow.AddDays(-7),
      _ => DateTime.SpecifyKind(DateTime.MinValue, DateTimeKind.Utc)
    };
    var ordered = parameters.Sort == "newest"
      ? query.OrderByDescending(t => t.CreatedAt).ThenByDescending(t => t.Id)
      : query.OrderByDescending(t => t.Likes.Count(l => !l.User.ExcludeVotes && l.CreatedAt >= since))
        .ThenByDescending(t => t.CreatedAt).ThenByDescending(t => t.Id);
    return await PagedList<TutorialDto>.CreateAsync(Project(ordered, userId), parameters.Page, parameters.PageSize);
  }

  private static Expression<Func<Tutorial, bool>>? BuildPredicate(FilterNode node)
  {
    if (node is FilterCondition condition)
    {
      if (condition.Field == "tagId")
      {
        var id = condition.Value.GetInt32();
        return t => t.Tags.Any(tag => tag.Id == id);
      }
      var date = TutorialSearchParams.ReadDate(condition.Value.GetString())!.Value;
      return condition.Field == "createdAfter" ? t => t.CreatedAt >= date : t => t.CreatedAt <= date;
    }
    var group = (FilterGroup)node;
    Expression<Func<Tutorial, bool>>? result = null;
    foreach (var child in group.Items)
    {
      var predicate = BuildPredicate(child);
      if (predicate == null) continue;
      if (result == null) { result = predicate; continue; }
      var right = new ReplaceParameter(predicate.Parameters[0], result.Parameters[0]).Visit(predicate.Body)!;
      result = Expression.Lambda<Func<Tutorial, bool>>(group.Operator == FilterOperator.And
        ? Expression.AndAlso(result.Body, right) : Expression.OrElse(result.Body, right), result.Parameters);
    }
    return result;
  }

  private sealed class ReplaceParameter(ParameterExpression from, ParameterExpression to) : ExpressionVisitor
  {
    protected override Expression VisitParameter(ParameterExpression node) => node == from ? to : node;
  }

  public static HashSet<int> Descendants(IReadOnlyCollection<TutorialTagDto> tree, int id)
  {
    var ids = new HashSet<int> { id };
    var pending = new Queue<int>();
    pending.Enqueue(id);
    while (pending.TryDequeue(out var parent))
      foreach (var child in tree.Where(tag => tag.ParentId == parent))
        if (ids.Add(child.Id)) pending.Enqueue(child.Id);
    return ids;
  }

  public Task<TutorialRevisionSnapshotDto?> GetRevisionSnapshotAsync(int revisionId, int? userId)
    => context.TutorialRevisions.Where(r => r.Id == revisionId).VisibleTo(userId)
      .Select(r => new TutorialRevisionSnapshotDto
      {
        Id = r.Id,
        TutorialId = r.TutorialId,
        Name = r.Name,
        Body = r.Body,
        Tags = r.Tags.OrderBy(t => t.Name).ThenBy(t => t.Id).Select(t => new TutorialTagDto(t.Id, t.Name, t.ParentId, t.IsGroupOnly)).ToList(),
        Prerequisites = r.Prerequisites.OrderBy(p => p.Prerequisite.Name).ThenBy(p => p.PrerequisiteId)
          .Select(p => new TutorialLinkDto(p.PrerequisiteId, p.Prerequisite.Name)).ToList(),
        Version = r.RevisionMetadata.Version,
        ParentRevisionId = r.RevisionMetadata.ParentRevisionId,
        RowVersion = r.RevisionMetadata.RowVersion,
        Status = r.RevisionMetadata.Status.ToString(),
        Comment = r.RevisionMetadata.Comment,
        CreatedAt = r.RevisionMetadata.CreatedAt,
        UpdatedAt = r.RevisionMetadata.UpdatedAt,
        CreatedBy = r.RevisionMetadata.CreatedBy == null ? null : r.RevisionMetadata.CreatedBy.UserName,
        CreatedById = r.RevisionMetadata.CreatedById,
        UpdatedBy = r.RevisionMetadata.UpdatedBy == null ? null : r.RevisionMetadata.UpdatedBy.UserName,
        UpdatedById = r.RevisionMetadata.UpdatedById
      }).SingleOrDefaultAsync();

  public async Task<bool> DeleteAsync(int id)
  {
    var tutorial = await context.Tutorials.SingleOrDefaultAsync(t => t.Id == id);
    if (tutorial == null) return false;
    context.Tutorials.Remove(tutorial);
    return true;
  }
}
