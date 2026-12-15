using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data;

public class UserRepository(DataContext context) : IUserRepository
{
  public async Task<MemberDto?> GetMemberAsync(string username)
  {
    return await context.Users
      .Where(user => user.NormalizedUserName == username.ToUpperInvariant())
      .Select(user => new MemberDto
      {
        Username = user.UserName,
        Id = user.Id,
      })
      .SingleOrDefaultAsync();
  }

  private IQueryable<User> Search(UserParams parameters)
  {
    var query = context.Users.AsQueryable();
    if (!string.IsNullOrWhiteSpace(parameters.Username))
    {
      var username = parameters.Username.ToLower();
      query = query.Where(user => user.UserName != null && user.UserName.ToLower().Contains(username));
    }
    return query;
  }

  public Task<PagedList<MemberDto>> GetMembersAsync(UserParams parameters)
    => PagedList<MemberDto>.CreateAsync(Search(parameters).OrderByDescending(user => user.Id)
      .Select(user => new MemberDto { Id = user.Id, Username = user.UserName }), parameters.Page, parameters.PageSize);

  public Task<PagedList<UserWithRolesDto>> GetUsersWithRolesAsync(AdminUserParams parameters)
  {
    var query = Search(parameters);
    if (!string.IsNullOrWhiteSpace(parameters.Role))
    {
      var role = parameters.Role.Trim().ToUpperInvariant();
      query = query.Where(user => user.UserRoles.Any(membership => membership.Role.NormalizedName == role));
    }
    return PagedList<UserWithRolesDto>.CreateAsync(query.OrderByDescending(user => user.Id)
      .Select(user => new UserWithRolesDto
      {
        Id = user.Id,
        Username = user.UserName,
        ConcurrencyStamp = user.ConcurrencyStamp,
        Roles = user.UserRoles.Select(membership => membership.Role.Name!).ToList()
      }), parameters.Page, parameters.PageSize);
  }

  public async Task<User?> GetUserByIdAsync(int id)
  {
    return await context.Users.FindAsync(id); // find via primary key, which is Id
  }

  public async Task<User?> GetUserByUsernameAsync(string username)
  {
    return await context.Users
      .SingleOrDefaultAsync(u => u.NormalizedUserName == username.ToUpperInvariant());
  }
}
