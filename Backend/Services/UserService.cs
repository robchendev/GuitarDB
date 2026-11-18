using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;

namespace Backend.Services;

public class UserService(IUserRepository userRepository) : IUserService
{
  public async Task<ServiceResult<UserRevisionStatisticsDto>> GetRevisionStatisticsAsync(int id)
  {
    var statistics = await userRepository.GetRevisionStatisticsAsync(id);
    return statistics == null
      ? ServiceResult<UserRevisionStatisticsDto>.Failure(404, $"User {id} not found")
      : ServiceResult<UserRevisionStatisticsDto>.Success(200, statistics);
  }

  public async Task<PagedList<MemberDto>> GetUsersAsync(UserParams userParams, HttpResponse response)
  {
    var users = await userRepository.GetMembersAsync(userParams);
    response.AddPaginationHeader(users);

    return users;
  }

  public async Task<ServiceResult<MemberDto>> GetUserAsync(string username)
  {
    var user = await userRepository.GetMemberAsync(username);
    if (user == null) return ServiceResult<MemberDto>.Failure(404, $"User {username} not found");

    return ServiceResult<MemberDto>.Success(200, user);
  }
}
