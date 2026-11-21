using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;

namespace Backend.Interfaces.Repository;

public interface IUserRepository
{
  Task<UserRevisionStatisticsDto?> GetRevisionStatisticsAsync(int id);

  /// <summary>
  /// Retrieves a user by their unique ID.
  /// </summary>
  /// <param name="id">The ID of the user to retrieve.</param>
  /// <returns><see cref="User"/> if found; otherwise, <c>null</c>.</returns>
  Task<User?> GetUserByIdAsync(int id);

  /// <summary> 
  /// Retrieves a user by their unique username.
  /// </summary>
  /// <param name="username">The username of the user to retrieve.</param>
  /// <returns><see cref="User"/> if found; otherwise, <c>null</c>.</returns>
  Task<User?> GetUserByUsernameAsync(string username);

  /// <summary>
  /// Retrieves a list of users.
  /// </summary>
  /// <param name="userParams">The username of the user to retrieve.</param>
  /// <returns>A paginated list of <see cref="MemberDto"/> objects.</returns>
  Task<PagedList<MemberDto>> GetMembersAsync(UserParams userParams);
  Task<PagedList<UserWithRolesDto>> GetUsersWithRolesAsync(AdminUserParams parameters);

  /// <summary>
  /// Retrieves a user by their unique username.
  /// </summary>
  /// <param name="username">Query params for users.</param>
  /// <returns><see cref="MemberDto"/> if found; otherwise, <c>null</c>.</returns>
  Task<MemberDto?> GetMemberAsync(string username);
}
