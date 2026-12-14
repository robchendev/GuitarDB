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

public class AdminService(UserManager<User> userManager, DataContext context, IUserRepository userRepository,
  ILogger<AdminService> logger) : IAdminService
{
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
