using System.Security.Claims;
using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Backend.Interfaces.Repository;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class AdminService(UserManager<User> userManager, DataContext context, IUserVerificationRepository verifications,
  ILogger<AdminService> logger) : IAdminService
{
  public Task<PagedList<UserVerificationSummaryDto>> GetVerificationUsersAsync(UserParams parameters)
    => verifications.GetUsersAsync(parameters);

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
    if (!new[] { "Guitar", "Brand", "Luthier", "Guitarist" }.Contains(input.EntityType) || input.EntityId <= 0
      || (input.Extended && input.EntityType is not ("Brand" or "Luthier")))
      return ServiceResult<int>.Failure(400, "Only Brand and Luthier verification can be extended.");
    try
    {
      await using var transaction = await context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
      var admin = await userManager.GetUserAsync(actor);
      if (admin == null) return ServiceResult<int>.Failure(401, "Authentication is required.");
      if (!await userManager.IsInRoleAsync(admin, ApplicationRoles.Admin))
        return ServiceResult<int>.Failure(403, "Only admins can change verification grants.");
      var user = await userManager.FindByIdAsync(userId.ToString());
      if (user == null) return ServiceResult<int>.Failure(404, "User not found.");
      var current = await verifications.FindAsync(userId, input.EntityType, input.EntityId);
      if (remove)
      {
        if (current == null) return ServiceResult<int>.Failure(404, "Verification not found.");
        verifications.Remove(current);
      }
      else
      {
        if (!await verifications.TargetExistsAsync(input.EntityType, input.EntityId))
          return ServiceResult<int>.Failure(400, "Verification requires an existing public entity.");
        if (current == null) verifications.Add(userId, input, admin.Id);
        else
        {
          if (current is UserBrandVerification brand) brand.Extended = input.Extended;
          if (current is UserLuthierVerification luthier) luthier.Extended = input.Extended;
          current.GrantedById = admin.Id;
          current.GrantedAt = DateTime.UtcNow;
        }
      }
      user.UpdatedAt = DateTime.UtcNow;
      user.UpdatedById = admin.Id;
      var result = await userManager.UpdateSecurityStampAsync(user);
      if (!result.Succeeded) return ServiceResult<int>.Failure(409, "The user changed. Reload before editing verification.");
      await context.SaveChangesAsync();
      await transaction.CommitAsync();
      return ServiceResult<int>.Success(200, userId);
    }
    catch (DbUpdateException ex) when (ex.InnerException is PostgresException pg &&
      pg.SqlState is PostgresErrorCodes.ForeignKeyViolation or PostgresErrorCodes.UniqueViolation or PostgresErrorCodes.SerializationFailure)
    {
      logger.LogWarning(ex, "Verification grant changed concurrently.");
      return ServiceResult<int>.Failure(409, "Verification or catalog data changed. Reload before trying again.");
    }
    catch (PostgresException ex) when (ex.SqlState is PostgresErrorCodes.SerializationFailure or PostgresErrorCodes.DeadlockDetected)
    {
      logger.LogWarning(ex, "Verification grant transaction conflicted.");
      return ServiceResult<int>.Failure(409, "Verification changed. Reload before trying again.");
    }
  }

  // TODO: much of this should be in a Repository layer
  public async Task<PagedList<UserWithRolesDto>> GetUsersWithRolesAsync(AdminUserParams userParams, HttpResponse response)
  {
    var usersQuery = userManager.Users;
    if (!string.IsNullOrWhiteSpace(userParams.Role))
    {
      var role = userParams.Role.Trim().ToUpperInvariant();
      usersQuery = usersQuery.Where(user => user.UserRoles.Any(membership => membership.Role.NormalizedName == role));
    }
    var query = usersQuery
      .OrderByDescending(u => u.Id)
      .Select(u => new UserWithRolesDto
      {
        Id = u.Id,
        Username = u.UserName,
        Roles = u.UserRoles.Select(r => r.Role.Name!).ToList()
      });

    if (!string.IsNullOrWhiteSpace(userParams.Username))
    {
      var normalizedName = userParams.Username.ToLower();
      query = query
        .Where(u => u.Username != null && u.Username.ToLower().Contains(normalizedName));
    }

    var users = await PagedList<UserWithRolesDto>.CreateAsync(query, userParams.Page, userParams.PageSize);
    response.AddPaginationHeader(users);

    return users;
  }

  public async Task<ServiceResult<List<string>>> EditRolesAsync(string username, string roles, ClaimsPrincipal currentUserClaims)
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

    await using var transaction = await context.Database.BeginTransactionAsync(System.Data.IsolationLevel.Serializable);
    var user = await userManager.FindByNameAsync(username);
    if (user == null) return ServiceResult<List<string>>.Failure(400, "User not found");

    var userRoles = await userManager.GetRolesAsync(user);

    var currentUser = await userManager.GetUserAsync(currentUserClaims);
    if (currentUser == null)
      return ServiceResult<List<string>>.Failure(401, "Unauthorized");
    if (!await userManager.IsInRoleAsync(currentUser, ApplicationRoles.Admin))
      return ServiceResult<List<string>>.Failure(403, "Only admins can change roles.");

    if (currentUser.NormalizedUserName == username.ToUpperInvariant() && !selectedRoles.Contains("Admin"))
    {
      return ServiceResult<List<string>>.Failure(400, "Admins are not allowed to remove the admin role from themselves.");
    }

    var result = await userManager.AddToRolesAsync(user, selectedRoles.Except(userRoles));
    if (!result.Succeeded) return ServiceResult<List<string>>.Failure(400, "Failed to add to roles");

    result = await userManager.RemoveFromRolesAsync(user, userRoles.Except(selectedRoles));
    if (!result.Succeeded) return ServiceResult<List<string>>.Failure(400, "Failed to remove from roles");

    user.UpdatedById = currentUser.Id;
    user.UpdatedAt = DateTime.UtcNow;
    result = await userManager.UpdateSecurityStampAsync(user);
    if (!result.Succeeded)
      return ServiceResult<List<string>>.Failure(409, "The user changed while updating roles. Reload before trying again.");

    var updatedRoles = await userManager.GetRolesAsync(user);
    await transaction.CommitAsync();
    return ServiceResult<List<string>>.Success(200, [.. updatedRoles]);
  }
}
