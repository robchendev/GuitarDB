using System.Data;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class GuitaristLinkService(DataContext context, ILogger<GuitaristLinkService> logger)
{
  public Task<GuitaristLinkDto?> GetMineAsync(int userId)
    => context.GuitaristAccountLinks.Where(l => l.UserId == userId)
      .Select(l => new GuitaristLinkDto(l.GuitaristId, l.Guitarist.Name, l.User.ShowGuitaristLink)).SingleOrDefaultAsync();

  public async Task<ServiceResult<int>> SetVisibilityAsync(int userId, bool show)
  {
    var user = await context.Users.SingleOrDefaultAsync(u => u.Id == userId);
    if (user == null) return ServiceResult<int>.Failure(401, "Sign in to continue.");
    user.ShowGuitaristLink = show;
    user.ConcurrencyStamp = Guid.NewGuid().ToString();
    try
    {
      await context.SaveChangesAsync();
      return ServiceResult<int>.Success(200, userId);
    }
    catch (DbUpdateConcurrencyException ex)
    {
      logger.LogWarning(ex, "Guitarist link display preference changed concurrently.");
      return ServiceResult<int>.Failure(409, "Your account changed. Reload Settings before saving.");
    }
  }

  public async Task<ServiceResult<int>> RequestAsync(int userId, GuitaristLinkRequestInput input)
  {
    if (string.IsNullOrWhiteSpace(input.Proof) || input.Proof.Length > 4000)
      return ServiceResult<int>.Failure(400, "Proof must contain 1 to 4000 characters.");
    if (!await context.Guitarists.AnyAsync(g => g.Id == input.GuitaristId))
      return ServiceResult<int>.Failure(400, "Select an existing Guitarist.");
    var request = new GuitaristLinkRequest { UserId = userId, GuitaristId = input.GuitaristId, Proof = input.Proof.Trim() };
    context.GuitaristLinkRequests.Add(request);
    try
    {
      await context.SaveChangesAsync();
      return ServiceResult<int>.Success(201, request.Id);
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Guitarist link request conflicted with related data.");
      return ServiceResult<int>.Failure(409, "A pending request already exists or the selected entry changed.");
    }
  }

  public Task<PagedList<GuitaristLinkUserDto>> GetUsersAsync(UserParams parameters)
  {
    var query = context.Users.AsQueryable();
    if (!string.IsNullOrWhiteSpace(parameters.Username))
    {
      var name = parameters.Username.ToUpperInvariant();
      query = query.Where(u => u.NormalizedUserName != null && u.NormalizedUserName.Contains(name));
    }
    return PagedList<GuitaristLinkUserDto>.CreateAsync(
      from user in query.OrderBy(u => u.Id)
      join link in context.GuitaristAccountLinks on user.Id equals link.UserId into links
      from link in links.DefaultIfEmpty()
      select new GuitaristLinkUserDto(user.Id, user.UserName, link == null ? null : link.GuitaristId,
        link == null ? null : link.Guitarist.Name), parameters.Page, parameters.PageSize);
  }

  public Task<PagedList<GuitaristLinkRequestDto>> GetRequestsAsync(RevisionParams parameters)
    => PagedList<GuitaristLinkRequestDto>.CreateAsync(context.GuitaristLinkRequests
      .Where(r => r.Status == GuitaristLinkRequestStatus.Pending).OrderBy(r => r.Id)
      .Select(r => new GuitaristLinkRequestDto(r.Id, r.UserId, r.User.UserName, r.GuitaristId,
        r.Guitarist.Name, r.Proof, r.CreatedAt, r.RowVersion)), parameters.Page, parameters.PageSize);

  public Task<ServiceResult<int>> SetLinkAsync(int userId, int guitaristId, RevisionActor actor)
    => RunAdminAsync(actor, async actorId =>
    {
      var error = await AddLinkAsync(userId, guitaristId, actorId);
      return error ?? ServiceResult<int>.Success(200, userId);
    });

  public Task<ServiceResult<int>> RemoveLinkAsync(int userId, int guitaristId, RevisionActor actor)
    => RunAdminAsync(actor, async actorId =>
    {
      var link = await context.GuitaristAccountLinks.SingleOrDefaultAsync(l => l.UserId == userId && l.GuitaristId == guitaristId);
      if (link == null) return ServiceResult<int>.Failure(404, "Account link not found.");
      context.GuitaristAccountLinks.Remove(link);
      var user = await context.Users.SingleAsync(u => u.Id == userId);
      user.ShowGuitaristLink = false;
      ModerationService.Record(context, actorId, "Guitarist account link", "User", userId,
        new { GuitaristId = guitaristId }, new { GuitaristId = (int?)null });
      return ServiceResult<int>.Success(200, userId);
    });

  public Task<ServiceResult<int>> ReviewRequestAsync(int id, GuitaristLinkReviewInput input, RevisionActor actor)
    => RunAdminAsync(actor, async actorId =>
    {
      var request = await context.GuitaristLinkRequests.SingleOrDefaultAsync(r => r.Id == id);
      if (request == null) return ServiceResult<int>.Failure(404, "Request not found.");
      if (request.Status != GuitaristLinkRequestStatus.Pending || request.RowVersion != input.RowVersion)
        return ServiceResult<int>.Failure(409, "The request changed. Reload before reviewing.");
      if (input.Approve && await AddLinkAsync(request.UserId, request.GuitaristId, actorId) is { } error) return error;
      request.Status = input.Approve ? GuitaristLinkRequestStatus.Approved : GuitaristLinkRequestStatus.Rejected;
      request.ReviewedById = actorId;
      request.ReviewedAt = DateTime.UtcNow;
      return ServiceResult<int>.Success(200, request.Id);
    });

  private async Task<ServiceResult<int>?> AddLinkAsync(int userId, int guitaristId, int actorId)
  {
    if (!await context.Users.AnyAsync(u => u.Id == userId) || !await context.Guitarists.AnyAsync(g => g.Id == guitaristId))
      return ServiceResult<int>.Failure(404, "User or Guitarist not found.");
    var existing = await context.GuitaristAccountLinks.SingleOrDefaultAsync(l => l.UserId == userId);
    if (existing?.GuitaristId == guitaristId) return null;
    if (existing != null || await context.GuitaristAccountLinks.AnyAsync(l => l.GuitaristId == guitaristId))
      return ServiceResult<int>.Failure(409, "This account or Guitarist is already linked. Remove that link first.");
    context.GuitaristAccountLinks.Add(new GuitaristAccountLink { UserId = userId, GuitaristId = guitaristId, LinkedById = actorId });
    ModerationService.Record(context, actorId, "Guitarist account link", "User", userId, new { GuitaristId = (int?)null }, new { GuitaristId = guitaristId });
    return null;
  }

  private async Task<ServiceResult<int>> RunAdminAsync(RevisionActor actor, Func<int, Task<ServiceResult<int>>> work)
  {
    if (actor.UserId == null) return ServiceResult<int>.Failure(401, "Sign in to continue.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      if (!await context.UserRoles.AnyAsync(r => r.UserId == actor.UserId && r.Role.Name == ApplicationRoles.Admin))
        return ServiceResult<int>.Failure(403, "Only admins can manage Guitarist account links.");
      var result = await work(actor.UserId.Value);
      if (!result.IsSuccess) return result;
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return result;
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Guitarist account links changed concurrently.");
      return ServiceResult<int>.Failure(409, "Account links or requests changed. Reload before trying again.");
    }
  }
}
