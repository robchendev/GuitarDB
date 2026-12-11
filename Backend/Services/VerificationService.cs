using System.Security.Claims;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class VerificationService(DataContext context, UserManager<User> users,
  IUserVerificationRepository verifications, ILogger<VerificationService> logger) : IVerificationService
{
  public Task<PagedList<UserVerificationDto>> GetPublicAsync(int userId, RevisionParams parameters)
    => verifications.GetPublicAsync(userId, parameters);

  public async Task<ServiceResult<int>> SubmitAsync(VerificationRequestInput input, ClaimsPrincipal actor)
  {
    var user = await users.GetUserAsync(actor);
    if (user == null) return ServiceResult<int>.Failure(401, "Sign in to continue.");
    if (string.IsNullOrWhiteSpace(input.Proof) || input.Proof.Length > 4000)
      return ServiceResult<int>.Failure(400, "Proof must be 1 to 4000 characters.");
    var name = await verifications.TargetNameAsync(input.EntityType, input.EntityId);
    if (name == null) return ServiceResult<int>.Failure(400, "Select an existing entry.");
    var request = new VerificationRequest
    {
      UserId = user.Id,
      EntityType = input.EntityType,
      EntityId = input.EntityId,
      EntityName = name,
      Proof = input.Proof.Trim()
    };
    context.VerificationRequests.Add(request);
    try
    {
      await context.SaveChangesAsync();
      return ServiceResult<int>.Success(201, request.Id);
    }
    catch (Exception ex) when (PostgresWriteConflict.IsUniqueViolation(ex))
    {
      logger.LogWarning(ex, "Duplicate verification request was rejected.");
      return ServiceResult<int>.Failure(409, "You already have a pending request for this entry.");
    }
    catch (Exception ex) when (PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Verification request could not be submitted.");
      return ServiceResult<int>.Failure(409, "Request could not be submitted because related data changed. Reload and try again.");
    }
  }

  public async Task<ServiceResult<VerificationVisibilityDto>> GetVisibilityAsync(ClaimsPrincipal actor)
  {
    var user = await users.GetUserAsync(actor);
    return user == null
      ? ServiceResult<VerificationVisibilityDto>.Failure(401, "Sign in to continue.")
      : ServiceResult<VerificationVisibilityDto>.Success(200, Visibility(user));
  }

  public async Task<ServiceResult<VerificationVisibilityDto>> SetVisibilityAsync(VerificationVisibilityDto input, ClaimsPrincipal actor)
  {
    var user = await users.GetUserAsync(actor);
    if (user == null) return ServiceResult<VerificationVisibilityDto>.Failure(401, "Sign in to continue.");
    user.ShowGuitarVerifications = input.Guitar;
    user.ShowBrandVerifications = input.Brand;
    user.ShowLuthierVerifications = input.Luthier;
    user.ShowGuitaristVerifications = input.Guitarist;
    user.UpdatedAt = DateTime.UtcNow;
    user.UpdatedById = user.Id;
    var result = await users.UpdateAsync(user);
    if (!result.Succeeded)
      return ServiceResult<VerificationVisibilityDto>.Failure(409, "Your account changed. Reload Settings and try again.");
    return ServiceResult<VerificationVisibilityDto>.Success(200, Visibility(user));
  }

  private static VerificationVisibilityDto Visibility(User user) => new()
  {
    Guitar = user.ShowGuitarVerifications,
    Brand = user.ShowBrandVerifications,
    Luthier = user.ShowLuthierVerifications,
    Guitarist = user.ShowGuitaristVerifications
  };
}
