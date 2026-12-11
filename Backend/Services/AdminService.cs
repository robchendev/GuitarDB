using System.Security.Claims;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Backend.Interfaces.Repository;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Backend.Services;

public class AdminService(UserManager<User> userManager, DataContext context, IUserRepository userRepository, IUserVerificationRepository verifications,
  ILogger<AdminService> logger) : IAdminService
{
  public Task<PagedList<UserVerificationSummaryDto>> GetVerificationUsersAsync(UserParams parameters)
    => verifications.GetUsersAsync(parameters);

  public Task<PagedList<VerificationRequestDto>> GetVerificationRequestsAsync(RevisionParams parameters)
    => verifications.GetRequestsAsync(parameters);

  public async Task<ServiceResult<int>> ReviewVerificationAsync(int requestId, ReviewVerificationInput input, ClaimsPrincipal actor)
  {
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
      var adminResult = await GetAuthorizedAdminAsync(actor, "Only admins can change verification grants.");
      if (!adminResult.IsSuccess) return ServiceResult<int>.Failure(adminResult.StatusCode, adminResult.Message!);
      var admin = adminResult.Data!;
      var request = await context.VerificationRequests.SingleOrDefaultAsync(r => r.Id == requestId);
      if (request == null) return ServiceResult<int>.Failure(404, "Verification request not found.");
      if (request.Status != VerificationRequestStatus.Pending)
        return ServiceResult<int>.Failure(409, "Request already reviewed. Reload the list.");
      if (!input.Approve)
      {
        MarkReviewed(request, admin.Id, VerificationRequestStatus.Rejected);
        await context.SaveChangesAsync();
        await transaction.CommitAsync();
        return ServiceResult<int>.Success(200, request.Id);
      }

      var grant = GrantFromRequest(request);
      var validationError = ValidateVerificationInput(grant);
      if (validationError != null) return validationError;

      var user = await userManager.FindByIdAsync(request.UserId.ToString());
      if (user == null) return ServiceResult<int>.Failure(404, "User not found.");

      var current = await verifications.FindAsync(user.Id, grant.EntityType, grant.EntityId);
      var grantError = await ApplyApprovalGrantAsync(user.Id, grant, current, admin.Id);
      if (grantError != null) return grantError;

      MarkReviewed(request, admin.Id, VerificationRequestStatus.Approved);
      return await CommitGrantChangeAsync(user, admin.Id, transaction, user.Id);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Verification grant changed concurrently.");
      return ServiceResult<int>.Failure(409, "Verification or catalog data changed. Reload before trying again.");
    }
  }

  public async Task<ServiceResult<PagedList<UserVerificationDto>>> GetVerificationsAsync(int userId, RevisionParams parameters)
    => await userManager.Users.AnyAsync(user => user.Id == userId)
      ? ServiceResult<PagedList<UserVerificationDto>>.Success(200, await verifications.GetAsync(userId, parameters))
      : ServiceResult<PagedList<UserVerificationDto>>.Failure(404, "User not found.");

  public Task<ServiceResult<int>> SetVerificationAsync(int userId, UserVerificationInput input, ClaimsPrincipal actor)
    => ChangeVerificationAsync(userId, input, actor, false);
  public Task<ServiceResult<int>> RemoveVerificationAsync(int userId, UserVerificationInput input, ClaimsPrincipal actor)
    => ChangeVerificationAsync(userId, input, actor, true);

  private async Task<ServiceResult<int>> ChangeVerificationAsync(int userId, UserVerificationInput input, ClaimsPrincipal actor, bool remove)
  {
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
      var adminResult = await GetAuthorizedAdminAsync(actor, "Only admins can change verification grants.");
      if (!adminResult.IsSuccess) return ServiceResult<int>.Failure(adminResult.StatusCode, adminResult.Message!);
      var admin = adminResult.Data!;

      var validationError = ValidateVerificationInput(input);
      if (validationError != null) return validationError;

      var user = await userManager.FindByIdAsync(userId.ToString());
      if (user == null) return ServiceResult<int>.Failure(404, "User not found.");

      var current = await verifications.FindAsync(userId, input.EntityType, input.EntityId);
      if (remove)
      {
        var removeError = ApplyGrantRemoval(current, input);
        if (removeError != null) return removeError;
      }
      else
      {
        var setError = await ApplyManualGrantAsync(userId, input, current, admin.Id);
        if (setError != null) return setError;
      }

      return await CommitGrantChangeAsync(user, admin.Id, transaction, userId);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Verification grant changed concurrently.");
      return ServiceResult<int>.Failure(409, "Verification or catalog data changed. Reload before trying again.");
    }
  }

  private static UserVerificationInput GrantFromRequest(VerificationRequest request) => new()
  {
    EntityType = request.EntityType,
    EntityId = request.EntityId,
    Extended = false,
    LinkedAccount = request.EntityType == "Guitarist"
  };

  private static ServiceResult<int>? ValidateVerificationInput(UserVerificationInput input)
  {
    if (!new[] { "Guitar", "Brand", "Luthier", "Guitarist" }.Contains(input.EntityType) || input.EntityId <= 0)
      return ServiceResult<int>.Failure(400, "Select a valid entity.");
    if (input.Extended && input.EntityType is not ("Brand" or "Luthier"))
      return ServiceResult<int>.Failure(400, "Only Brand and Luthier verification can be extended; only Guitarist accounts can be linked.");
    if (input.LinkedAccount && input.EntityType != "Guitarist")
      return ServiceResult<int>.Failure(400, "Only Brand and Luthier verification can be extended; only Guitarist accounts can be linked.");
    return null;
  }

  private async Task<ServiceResult<User>> GetAuthorizedAdminAsync(ClaimsPrincipal actor, string forbiddenMessage)
  {
    var admin = await userManager.GetUserAsync(actor);
    if (admin == null) return ServiceResult<User>.Failure(401, "Authentication is required.");
    return await userManager.IsInRoleAsync(admin, ApplicationRoles.Admin)
      ? ServiceResult<User>.Success(200, admin)
      : ServiceResult<User>.Failure(403, forbiddenMessage);
  }

  private static void MarkReviewed(VerificationRequest request, int reviewerId, VerificationRequestStatus status)
  {
    request.Status = status;
    request.ReviewedById = reviewerId;
    request.ReviewedAt = DateTime.UtcNow;
  }

  private async Task<ServiceResult<int>?> ApplyManualGrantAsync(int userId, UserVerificationInput input, UserVerification? current, int adminId)
  {
    if (!await verifications.TargetExistsAsync(input.EntityType, input.EntityId))
      return ServiceResult<int>.Failure(400, "Verification requires an existing public entity.");
    if (input.LinkedAccount && await HasLinkConflictAsync(userId, input.EntityId))
      return ServiceResult<int>.Failure(409, "This account or Guitarist is already linked. Remove that link first.");
    if (current == null)
    {
      verifications.Add(userId, input, adminId);
      return null;
    }

    if (current is UserBrandVerification brand) brand.Extended = input.Extended;
    if (current is UserLuthierVerification luthier) luthier.Extended = input.Extended;
    if (current is UserGuitaristVerification guitarist)
    {
      if (input.LinkedAccount) guitarist.LinkedAccount = true;
      else guitarist.OrdinaryGrant = true;
    }
    current.GrantedById = adminId;
    current.GrantedAt = DateTime.UtcNow;
    return null;
  }

  private async Task<ServiceResult<int>?> ApplyApprovalGrantAsync(int userId, UserVerificationInput input, UserVerification? current, int adminId)
  {
    if (!await verifications.TargetExistsAsync(input.EntityType, input.EntityId))
      return ServiceResult<int>.Failure(400, "Verification requires an existing public entity.");
    if (input.LinkedAccount && await HasLinkConflictAsync(userId, input.EntityId))
      return ServiceResult<int>.Failure(409, "This account or Guitarist is already linked. Remove that link first.");
    if (current == null)
    {
      verifications.Add(userId, input, adminId);
      return null;
    }

    if (current is UserGuitaristVerification guitarist) guitarist.LinkedAccount = true;
    current.GrantedById = adminId;
    current.GrantedAt = DateTime.UtcNow;
    return null;
  }

  private ServiceResult<int>? ApplyGrantRemoval(UserVerification? current, UserVerificationInput input)
  {
    if (current == null) return ServiceResult<int>.Failure(404, "Verification not found.");
    if (current is UserGuitaristVerification guitarist)
    {
      if (input.LinkedAccount)
      {
        if (!guitarist.LinkedAccount) return ServiceResult<int>.Failure(404, "Account link not found.");
        guitarist.LinkedAccount = false;
      }
      else
      {
        if (!guitarist.OrdinaryGrant) return ServiceResult<int>.Failure(404, "User verification not found.");
        guitarist.OrdinaryGrant = false;
      }
      if (!guitarist.LinkedAccount && !guitarist.OrdinaryGrant) verifications.Remove(current);
      return null;
    }

    verifications.Remove(current);
    return null;
  }

  private Task<bool> HasLinkConflictAsync(int userId, int guitaristId)
    => context.UserGuitaristVerifications.AnyAsync(v => v.LinkedAccount
      && (v.UserId == userId || v.GuitaristId == guitaristId)
      && !(v.UserId == userId && v.GuitaristId == guitaristId));

  private async Task<ServiceResult<int>> CommitGrantChangeAsync(User user, int adminId, IDbContextTransaction transaction, int resultData)
  {
    user.UpdatedAt = DateTime.UtcNow;
    user.UpdatedById = adminId;
    var result = await userManager.UpdateSecurityStampAsync(user);
    if (!result.Succeeded) return ServiceResult<int>.Failure(409, "The user changed. Reload before editing verification.");
    await context.SaveChangesAsync();
    await transaction.CommitAsync();
    return ServiceResult<int>.Success(200, resultData);
  }

  public async Task<PagedList<UserWithRolesDto>> GetUsersWithRolesAsync(AdminUserParams userParams, HttpResponse response)
  {
    var users = await userRepository.GetUsersWithRolesAsync(userParams);
    response.AddPaginationHeader(users);

    return users;
  }

  public async Task<ServiceResult<List<string>>> EditRolesAsync(string username, string roles, EditRolesInput input, ClaimsPrincipal currentUserClaims)
  {
    if (string.IsNullOrEmpty(roles)) return ServiceResult<List<string>>.Failure(400, "Must select at least one role");

    var selectedRoles = roles == "Empty" ? [] : roles.Split(",").ToArray();

    var allowedRoles = ApplicationRoles.All.ToHashSet(StringComparer.Ordinal);
    if (allowedRoles.Count < selectedRoles.Length) return ServiceResult<List<string>>.Failure(400, "Too many roles were selected");

    foreach (var role in selectedRoles)
    {
      if (!allowedRoles.Contains(role)) return ServiceResult<List<string>>.Failure(400, $"Role {role} is not allowed");
    }
    if (selectedRoles.Distinct().Count() != selectedRoles.Length)
      return ServiceResult<List<string>>.Failure(400, "Roles must be unique.");

    try
    {
      return await ChangeRolesAsync(username, selectedRoles, input, currentUserClaims);
    }
    catch (Exception ex) when (ex is DbUpdateConcurrencyException || PostgresWriteConflict.IsMatch(ex))
    {
      logger.LogWarning(ex, "Role assignment changed concurrently.");
      return RoleConflict();
    }
  }

  private async Task<ServiceResult<List<string>>> ChangeRolesAsync(string username, string[] selectedRoles, EditRolesInput input, ClaimsPrincipal currentUserClaims)
  {
    await using var transaction = await context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
    var currentUser = await userManager.GetUserAsync(currentUserClaims);
    if (currentUser == null)
      return ServiceResult<List<string>>.Failure(401, "Unauthorized");
    if (!await userManager.IsInRoleAsync(currentUser, ApplicationRoles.Admin))
      return ServiceResult<List<string>>.Failure(403, "Only admins can change roles.");

    var user = await userManager.FindByNameAsync(username);
    if (user == null || user.Id != input.UserId || user.ConcurrencyStamp != input.ConcurrencyStamp)
      return RoleConflict();

    if (currentUser.Id == user.Id && !selectedRoles.Contains(ApplicationRoles.Admin))
    {
      return ServiceResult<List<string>>.Failure(400, "Admins are not allowed to remove the admin role from themselves.");
    }

    var userRoles = await userManager.GetRolesAsync(user);
    var result = await userManager.AddToRolesAsync(user, selectedRoles.Except(userRoles));
    if (!result.Succeeded) return RoleChangeFailure(result, "Failed to add to roles");

    result = await userManager.RemoveFromRolesAsync(user, userRoles.Except(selectedRoles));
    if (!result.Succeeded) return RoleChangeFailure(result, "Failed to remove from roles");

    user.UpdatedById = currentUser.Id;
    user.UpdatedAt = DateTime.UtcNow;
    result = await userManager.UpdateSecurityStampAsync(user);
    if (!result.Succeeded)
      return RoleConflict();

    var updatedRoles = await userManager.GetRolesAsync(user);
    await transaction.CommitAsync();
    return ServiceResult<List<string>>.Success(200, [.. updatedRoles]);
  }

  private ServiceResult<List<string>> RoleChangeFailure(IdentityResult result, string message)
    => result.Errors.Any(error => error.Code == userManager.ErrorDescriber.ConcurrencyFailure().Code)
      ? RoleConflict()
      : ServiceResult<List<string>>.Failure(400, message);

  private static ServiceResult<List<string>> RoleConflict()
    => ServiceResult<List<string>>.Failure(409, "The user changed. Close this dialog and reopen it to review the latest roles.");
}
