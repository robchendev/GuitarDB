using System.Data;
using System.Text.Json;
using Backend.Common;
using Backend.Common.Interfaces;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class ModerationService(DataContext context, ILogger<ModerationService> logger)
{
  public async Task<ContributionPermissionsDto?> GetPermissionsAsync(int userId)
  {
    var account = await context.Users.Where(u => u.Id == userId).Select(u => new
    {
      u.CanEdit,
      u.CanVote,
      u.CanReview,
      Moderator = u.UserRoles.Any(r => r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator)
    }).SingleOrDefaultAsync();
    var settings = await context.ModerationSettings.AsNoTracking().SingleAsync();
    return account == null ? null : new(account.CanEdit, account.CanVote, account.CanReview,
      settings.EditingPaused, settings.ReviewsPaused, account.Moderator);
  }

  public Task<PagedList<UserControlsDto>> GetUsersAsync(UserParams parameters)
  {
    var users = context.Users.AsQueryable();
    if (!string.IsNullOrWhiteSpace(parameters.Username))
    {
      var name = parameters.Username.ToUpperInvariant();
      users = users.Where(u => u.NormalizedUserName != null && u.NormalizedUserName.Contains(name));
    }
    return PagedList<UserControlsDto>.CreateAsync(users.OrderBy(u => u.Id).Select(u => new UserControlsDto(
      u.Id, u.UserName, u.CanEdit, u.CanVote, u.CanReview, u.CanPostInForum, u.CountVotes,
      u.UserRoles.Any(r => r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator),
      u.ConcurrencyStamp!)), parameters.Page, parameters.PageSize);
  }

  public Task<ServiceResult<int>> SetUserAsync(int id, UserControlsInput input, RevisionActor actor)
    => RunAsync(actor, async actorId =>
    {
      var user = await context.Users.SingleOrDefaultAsync(u => u.Id == id);
      if (user == null) return ServiceResult<int>.Failure(404, "User not found.");
      var staff = await context.UserRoles.AnyAsync(r => r.UserId == id
        && (r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator));
      if (staff && !await IsAdminAsync(actorId))
        return ServiceResult<int>.Failure(403, "Only admins can change controls for staff accounts.");
      if (user.ConcurrencyStamp != input.ConcurrencyStamp)
        return ServiceResult<int>.Failure(409, "The account changed. Reload before saving.");
      var before = new { user.CanEdit, user.CanVote, user.CanReview, user.CanPostInForum, user.CountVotes };
      user.CanEdit = input.CanEdit;
      user.CanVote = input.CanVote;
      user.CanReview = input.CanReview;
      user.CanPostInForum = input.CanPostInForum;
      user.CountVotes = input.CountVotes;
      user.ConcurrencyStamp = Guid.NewGuid().ToString();
      user.UpdatedAt = DateTime.UtcNow;
      user.UpdatedById = actorId;
      Record(context, actorId, "Account controls", "User", id, before,
        new { user.CanEdit, user.CanVote, user.CanReview, user.CanPostInForum, user.CountVotes });
      return ServiceResult<int>.Success(200, id);
    });

  public async Task<ModerationSettingsDto> GetSettingsAsync()
    => await context.ModerationSettings.Select(s => new ModerationSettingsDto(s.EditingPaused, s.ReviewsPaused, s.RowVersion)).SingleAsync();

  public Task<ServiceResult<int>> SetSettingsAsync(ModerationSettingsDto input, RevisionActor actor)
    => RunAsync(actor, async actorId =>
    {
      var settings = await context.ModerationSettings.SingleAsync();
      if (settings.RowVersion != input.RowVersion) return ServiceResult<int>.Failure(409, "The pauses changed. Reload before saving.");
      var before = new { settings.EditingPaused, settings.ReviewsPaused };
      settings.EditingPaused = input.EditingPaused;
      settings.ReviewsPaused = input.ReviewsPaused;
      Record(context, actorId, "Emergency pauses", "Site", 1, before, new { settings.EditingPaused, settings.ReviewsPaused });
      return ServiceResult<int>.Success(200, 1);
    });

  public Task<EntityLockDto?> GetLockAsync(string type, int id)
    => type switch
    {
      "Guitar" => ReadLockAsync<Guitar>(id),
      "Tutorial" => ReadLockAsync<Tutorial>(id),
      "Brand" => ReadLockAsync<Brand>(id),
      "Luthier" => ReadLockAsync<Luthier>(id),
      "Material" => ReadLockAsync<Material>(id),
      "MaterialConstructionGrade" => ReadLockAsync<MaterialConstructionGrade>(id),
      "Pickup" => ReadLockAsync<Pickup>(id),
      "String set" => ReadLockAsync<StringSet>(id),
      "Tuner machine head" => ReadLockAsync<TunerMachineHead>(id),
      "Guitarist" => ReadLockAsync<Guitarist>(id),
      _ => Task.FromResult<EntityLockDto?>(null)
    };

  private Task<EntityLockDto?> ReadLockAsync<TEntity>(int id) where TEntity : class, IRevisableEntity
    => context.Set<TEntity>().Where(e => e.Id == id).Select(e => new EntityLockDto(e.IsLocked, e.RowVersion)).SingleOrDefaultAsync();

  public Task<ServiceResult<int>> SetLockAsync(string type, int id, EntityLockDto input, RevisionActor actor)
    => RunAsync(actor, async actorId =>
    {
      var entity = await FindEntityAsync(type, id);
      if (entity == null) return ServiceResult<int>.Failure(404, "Entry not found.");
      if (entity.RowVersion != input.RowVersion) return ServiceResult<int>.Failure(409, "The entry changed. Reload before saving.");
      Record(context, actorId, "Editing mode", type, id, entity.IsLocked, input.IsLocked);
      entity.IsLocked = input.IsLocked;
      return ServiceResult<int>.Success(200, id);
    });

  public Task<ServiceResult<int>> SetReviewVisibilityAsync(int guitarId, int userId, ReviewVisibilityDto input, RevisionActor actor)
    => RunAsync(actor, async actorId =>
    {
      var review = await context.GuitarReviews.SingleOrDefaultAsync(p => p.GuitarId == guitarId && p.UserId == userId);
      if (review == null) return ServiceResult<int>.Failure(404, "Review not found.");
      if (review.RowVersion != input.RowVersion) return ServiceResult<int>.Failure(409, "The review changed. Reload before moderating.");
      Record(context, actorId, "Review visibility", "GuitarReview", review.Id,
        new { guitarId, userId, review.IsHidden }, new { guitarId, userId, input.IsHidden });
      review.IsHidden = input.IsHidden;
      return ServiceResult<int>.Success(200, review.Id);
    });

  public Task<PagedList<ModerationAuditDto>> GetAuditAsync(RevisionParams parameters)
    => PagedList<ModerationAuditDto>.CreateAsync(context.ModerationAudits.OrderByDescending(a => a.Id)
      .Select(a => new ModerationAuditDto(a.Id, a.Actor == null ? null : a.Actor.UserName, a.CreatedAt,
        a.Action, a.TargetType, a.TargetId, a.Before, a.After)), parameters.Page, parameters.PageSize);

  public static void Record(DataContext context, int actorId, string action, string type, int id, object before, object after)
  {
    var oldValue = JsonSerializer.Serialize(before);
    var newValue = JsonSerializer.Serialize(after);
    if (oldValue == newValue) return;
    context.ModerationAudits.Add(new ModerationAudit
    {
      ActorId = actorId,
      Action = action,
      TargetType = type,
      TargetId = id,
      Before = oldValue,
      After = newValue
    });
  }

  private Task<bool> IsAdminAsync(int id)
    => context.UserRoles.AnyAsync(r => r.UserId == id && r.Role.Name == ApplicationRoles.Admin);

  private async Task<IRevisableEntity?> FindEntityAsync(string type, int id)
    => type switch
    {
      "Guitar" => await context.Guitars.SingleOrDefaultAsync(e => e.Id == id),
      "Tutorial" => await context.Tutorials.SingleOrDefaultAsync(e => e.Id == id),
      "Brand" => await context.Brands.SingleOrDefaultAsync(e => e.Id == id),
      "Luthier" => await context.Luthiers.SingleOrDefaultAsync(e => e.Id == id),
      "Material" => await context.Materials.SingleOrDefaultAsync(e => e.Id == id),
      "MaterialConstructionGrade" => await context.MaterialConstructionGrades.SingleOrDefaultAsync(e => e.Id == id),
      "Pickup" => await context.Pickups.SingleOrDefaultAsync(e => e.Id == id),
      "String set" => await context.StringSets.SingleOrDefaultAsync(e => e.Id == id),
      "Tuner machine head" => await context.TunerMachineHeads.SingleOrDefaultAsync(e => e.Id == id),
      "Guitarist" => await context.Guitarists.SingleOrDefaultAsync(e => e.Id == id),
      _ => null
    };

  private async Task<ServiceResult<int>> RunAsync(RevisionActor actor, Func<int, Task<ServiceResult<int>>> work)
  {
    if (actor.UserId == null) return ServiceResult<int>.Failure(401, "Sign in to continue.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable);
      if (!await context.UserRoles.AnyAsync(r => r.UserId == actor.UserId &&
        (r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator)))
        return ServiceResult<int>.Failure(403, "Only moderators can change moderation controls.");
      var result = await work(actor.UserId.Value);
      if (!result.IsSuccess) return result;
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return result;
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Moderation controls changed concurrently.");
      return ServiceResult<int>.Failure(409, "Related data changed. Reload before saving.");
    }
  }
}
