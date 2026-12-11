using System.Security.Claims;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IAdminService
{
  /// <summary>
  /// Gets all users with roles
  /// </summary>
  /// <returns>List of <see cref="UserWithRolesDto"/> containing basic user info and their roles.</returns>
  Task<PagedList<UserWithRolesDto>> GetUsersWithRolesAsync(AdminUserParams userParams, HttpResponse response);

  /// <summary>
  /// Overwrites a user's roles
  /// </summary>
  /// <param name="username">The user's username.</param>
  /// <param name="roles">The new roles to set for the user.</param>
  /// <param name="input">The user's ID and concurrency stamp from the role list.</param>
  /// <param name="currentUserClaims">The username of the authorized user that edits the roles.</param>
  /// <returns>List of roles.</returns>
  Task<ServiceResult<List<string>>> EditRolesAsync(string username, string roles, EditRolesInput input, ClaimsPrincipal currentUserClaims);
  Task<PagedList<UserVerificationSummaryDto>> GetVerificationUsersAsync(UserParams parameters);
  Task<ServiceResult<PagedList<UserVerificationDto>>> GetVerificationsAsync(int userId, RevisionParams parameters);
  Task<ServiceResult<int>> SetVerificationAsync(int userId, UserVerificationInput input, ClaimsPrincipal actor);
  Task<ServiceResult<int>> RemoveVerificationAsync(int userId, UserVerificationInput input, ClaimsPrincipal actor);
  Task<PagedList<VerificationRequestDto>> GetVerificationRequestsAsync(RevisionParams parameters);
  Task<ServiceResult<int>> ReviewVerificationAsync(int requestId, ReviewVerificationInput input, ClaimsPrincipal actor);
}
