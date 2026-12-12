using System.ComponentModel.DataAnnotations;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class SoundProfileService(ISoundProfileRepository profiles, ILogger<SoundProfileService> logger) : ISoundProfileService
{
  public async Task<ServiceResult<Dictionary<string, SoundProfileTraitDto>>> GetSummaryAsync(int guitarId, CancellationToken cancellationToken)
    => await profiles.GuitarExistsAsync(guitarId, cancellationToken)
      ? ServiceResult<Dictionary<string, SoundProfileTraitDto>>.Success(200, await profiles.GetSummaryAsync(guitarId, cancellationToken))
      : ServiceResult<Dictionary<string, SoundProfileTraitDto>>.Failure(404, "Guitar not found.");

  public async Task<ServiceResult<PagedList<SoundProfileVoteDto>>> GetAllAsync(int guitarId, PaginationParams parameters, CancellationToken cancellationToken)
    => await profiles.GuitarExistsAsync(guitarId, cancellationToken)
      ? ServiceResult<PagedList<SoundProfileVoteDto>>.Success(200, await profiles.GetAllAsync(guitarId, parameters))
      : ServiceResult<PagedList<SoundProfileVoteDto>>.Failure(404, "Guitar not found.");

  public async Task<ServiceResult<MySoundProfileDto>> GetMineAsync(int guitarId, int? userId, CancellationToken cancellationToken)
  {
    if (userId == null) return ServiceResult<MySoundProfileDto>.Failure(401, "Sign in to continue.");
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<MySoundProfileDto>.Failure(404, "Guitar not found.");
    return ServiceResult<MySoundProfileDto>.Success(200, new(await profiles.GetMineAsync(guitarId, userId.Value, cancellationToken)));
  }

  public async Task<ServiceResult<bool>> SaveAsync(int guitarId, int? userId, SoundProfileInput input, CancellationToken cancellationToken)
  {
    if (userId == null) return ServiceResult<bool>.Failure(401, "Sign in to continue.");
    var errors = input.Validate(new ValidationContext(input)).ToArray();
    if (errors.Length != 0) return ServiceResult<bool>.Failure(400, errors[0].ErrorMessage!);
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<bool>.Failure(404, "Guitar not found.");
    try
    {
      await profiles.SaveAsync(guitarId, userId.Value, input, cancellationToken);
      return ServiceResult<bool>.Success(200, true);
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Sound profile for guitar {GuitarId} could not be saved.", guitarId);
      return ServiceResult<bool>.Failure(409, "Your sound profile could not be saved because related data changed. Try again.");
    }
  }

  public async Task<ServiceResult<bool>> DeleteAsync(int guitarId, int? actorId, int? ownerId, bool canModerate, CancellationToken cancellationToken)
  {
    if (actorId == null) return ServiceResult<bool>.Failure(401, "Sign in to continue.");
    var target = ownerId ?? actorId.Value;
    if (target != actorId && !canModerate)
      return ServiceResult<bool>.Failure(403, "You cannot remove another contributor's sound profile.");
    if (!await profiles.GuitarExistsAsync(guitarId, cancellationToken))
      return ServiceResult<bool>.Failure(404, "Guitar not found.");
    return await profiles.DeleteAsync(guitarId, target, cancellationToken)
      ? ServiceResult<bool>.Success(204, true)
      : ServiceResult<bool>.Failure(404, "Sound profile not found.");
  }
}
