using System.ComponentModel.DataAnnotations;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Data;
using Microsoft.EntityFrameworkCore;
using System.Data;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class SoundProfileService(ISoundProfileRepository profiles, DataContext context, ILogger<SoundProfileService> logger) : ISoundProfileService
{
  public async Task<ServiceResult<Dictionary<string, SoundProfileTraitDto>>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken)
  {
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<Dictionary<string, SoundProfileTraitDto>>.Failure(StatusCodes.Status404NotFound, "Guitar not found.");
    if (!await IsEligibleAsync(guitarId, cancellationToken))
      return ServiceResult<Dictionary<string, SoundProfileTraitDto>>.Failure(StatusCodes.Status400BadRequest, SoundProfileEligibility.IneligibleMessage);
    return ServiceResult<Dictionary<string, SoundProfileTraitDto>>.Success(StatusCodes.Status200OK, await profiles.GetSummaryAsync(guitarId, cancellationToken));
  }

  public async Task<ServiceResult<PagedList<SoundProfileVoteDto>>> GetAllAsync(int guitarId, SoundProfileParams parameters, CancellationToken cancellationToken, bool moderator = false)
  {
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<PagedList<SoundProfileVoteDto>>.Failure(StatusCodes.Status404NotFound, "Guitar not found.");
    if (!await IsEligibleAsync(guitarId, cancellationToken))
      return ServiceResult<PagedList<SoundProfileVoteDto>>.Failure(StatusCodes.Status400BadRequest, SoundProfileEligibility.IneligibleMessage);
    return ServiceResult<PagedList<SoundProfileVoteDto>>.Success(StatusCodes.Status200OK, await profiles.GetAllAsync(guitarId, parameters, moderator));
  }

  public async Task<ServiceResult<MySoundProfileDto>> GetMineAsync(int guitarId, int? userId, CancellationToken cancellationToken)
  {
    if (userId == null) return ServiceResult<MySoundProfileDto>.Failure(401, "Sign in to continue.");
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<MySoundProfileDto>.Failure(404, "Guitar not found.");
    var profile = await profiles.GetMineAsync(guitarId, userId.Value, cancellationToken);
    var hasStoredVote = await context.SoundProfileVotes.AnyAsync(vote => vote.GuitarId == guitarId && vote.UserId == userId.Value,
      cancellationToken);
    return ServiceResult<MySoundProfileDto>.Success(StatusCodes.Status200OK, new(profile, hasStoredVote));
  }

  public async Task<ServiceResult<PagedList<GuitarReviewExcerptDto>>> GetReviewExcerptsAsync(
    int guitarId, SoundProfileParams parameters, bool moderator, CancellationToken cancellationToken)
    => await profiles.GuitarExistsAsync(guitarId, cancellationToken)
      ? ServiceResult<PagedList<GuitarReviewExcerptDto>>.Success(200, await profiles.GetReviewExcerptsAsync(guitarId, parameters, moderator))
      : ServiceResult<PagedList<GuitarReviewExcerptDto>>.Failure(404, "Guitar not found.");

  public async Task<ServiceResult<GuitarReviewDto>> GetReviewAsync(
    int guitarId, int userId, int? viewerId, bool moderator, CancellationToken cancellationToken)
  {
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<GuitarReviewDto>.Failure(404, "Guitar not found.");
    var review = await profiles.GetReviewAsync(guitarId, userId, moderator || viewerId == userId, cancellationToken);
    return review == null ? ServiceResult<GuitarReviewDto>.Failure(404, "Review not found.")
      : ServiceResult<GuitarReviewDto>.Success(200, review);
  }

  public async Task<ServiceResult<MyGuitarReviewDto>> GetMyReviewAsync(int guitarId, int? userId, CancellationToken cancellationToken)
  {
    if (userId == null) return ServiceResult<MyGuitarReviewDto>.Failure(401, "Sign in to continue.");
    return await profiles.GuitarExistsAsync(guitarId, cancellationToken)
      ? ServiceResult<MyGuitarReviewDto>.Success(200, await profiles.GetMyReviewAsync(guitarId, userId.Value, cancellationToken))
      : ServiceResult<MyGuitarReviewDto>.Failure(404, "Guitar not found.");
  }

  public Task<ServiceResult<bool>> SaveVoteAsync(int guitarId, int? userId, SoundProfilePatchInput input, CancellationToken cancellationToken)
    => WriteAsync(guitarId, userId, async actorId =>
    {
      if (!await IsEligibleAsync(guitarId, cancellationToken))
        return ServiceResult<bool>.Failure(StatusCodes.Status400BadRequest, SoundProfileEligibility.IneligibleMessage);
      var errors = input.Validate(new ValidationContext(input)).ToArray();
      if (errors.Length != 0) return ServiceResult<bool>.Failure(400, errors[0].ErrorMessage!);
      if (!await context.Users.AnyAsync(u => u.Id == actorId && u.CanVote, cancellationToken))
        return ServiceResult<bool>.Failure(403, "Voting is not permitted.");
      await profiles.SaveVoteAsync(guitarId, actorId, input, cancellationToken);
      return ServiceResult<bool>.Success(200, true);
    }, cancellationToken, serializationRetries: 2);

  private Task<bool> IsEligibleAsync(int guitarId, CancellationToken cancellationToken)
    => context.Guitars.EligibleForSoundProfiles().AnyAsync(guitar => guitar.Id == guitarId, cancellationToken);

  public Task<ServiceResult<bool>> SaveReviewAsync(int guitarId, int? userId, GuitarReviewInput input, CancellationToken cancellationToken)
    => WriteAsync(guitarId, userId, async actorId =>
    {
      var errors = input.Validate(new ValidationContext(input)).ToArray();
      if (errors.Length != 0) return ServiceResult<bool>.Failure(400, errors[0].ErrorMessage!);
      var account = await context.Users.Where(u => u.Id == actorId).Select(u => new
      {
        u.CanReview,
        Moderator = u.UserRoles.Any(r => r.Role.Name == ApplicationRoles.Admin || r.Role.Name == ApplicationRoles.Moderator)
      }).SingleOrDefaultAsync(cancellationToken);
      if (account == null) return ServiceResult<bool>.Failure(401, "Sign in to continue.");
      if (!account.CanReview) return ServiceResult<bool>.Failure(403, "Review changes are not permitted.");
      if (!account.Moderator
        && await context.ModerationSettings.AnyAsync(s => s.ReviewsPaused, cancellationToken))
        return ServiceResult<bool>.Failure(403, "New or replacement review text is temporarily paused.");
      await profiles.SaveReviewAsync(guitarId, actorId, MultilineText.Normalize(input.Review), cancellationToken);
      return ServiceResult<bool>.Success(200, true);
    }, cancellationToken);

  public Task<ServiceResult<bool>> RemoveVoteAsync(int guitarId, int? userId, CancellationToken cancellationToken)
    => WriteAsync(guitarId, userId, async actorId =>
      await profiles.RemoveVoteAsync(guitarId, actorId, cancellationToken)
        ? ServiceResult<bool>.Success(204, true)
        : ServiceResult<bool>.Failure(404, "Sound profile vote not found."), cancellationToken, serializationRetries: 2);

  public Task<ServiceResult<bool>> RemoveReviewAsync(int guitarId, int? userId, CancellationToken cancellationToken)
    => WriteAsync(guitarId, userId, async actorId =>
      await profiles.RemoveReviewAsync(guitarId, actorId, cancellationToken)
        ? ServiceResult<bool>.Success(204, true)
        : ServiceResult<bool>.Failure(404, "Review not found."), cancellationToken);

  public Task<ServiceResult<bool>> DeleteAsync(int guitarId, int? actorId, int ownerId, bool canModerate, CancellationToken cancellationToken)
    => WriteAsync(guitarId, actorId, async _ =>
    {
      if (!canModerate) return ServiceResult<bool>.Failure(403, "Only moderators can delete a whole sound profile.");
      return await profiles.DeleteAsync(guitarId, ownerId, cancellationToken)
        ? ServiceResult<bool>.Success(204, true)
        : ServiceResult<bool>.Failure(404, "Sound profile not found.");
    }, cancellationToken, serializationRetries: 2);

  private async Task<ServiceResult<bool>> WriteAsync(int guitarId, int? actorId,
    Func<int, Task<ServiceResult<bool>>> write, CancellationToken cancellationToken, int serializationRetries = 0)
  {
    if (actorId == null) return ServiceResult<bool>.Failure(401, "Sign in to continue.");
    for (var attempt = 0; ; attempt++)
    {
      try
      {
        await using var transaction = await context.Database.BeginTransactionAsync(IsolationLevel.Serializable, cancellationToken);
        if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
          return ServiceResult<bool>.Failure(404, "Guitar not found.");
        var result = await write(actorId.Value);
        if (result.IsSuccess) await transaction.CommitAsync(cancellationToken);
        return result;
      }
      catch (Exception ex) when (attempt < serializationRetries && PostgresWriteConflict.IsSerializationFailure(ex))
      {
        logger.LogDebug("Retrying the vote for guitar {GuitarId} after a serialization conflict.", guitarId);
      }
      catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
      {
        logger.LogWarning(ex, "Contribution for guitar {GuitarId} conflicted with related data.", guitarId);
        return ServiceResult<bool>.Failure(409, "Your changes could not be saved because related data changed. Try again.");
      }
    }
  }
}
