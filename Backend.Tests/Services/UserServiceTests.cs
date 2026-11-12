using System.Text.Json;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Tests.Services.Fixtures;
using Moq;

namespace Backend.Tests.Services;

[Collection("UserService Collection")]
public class UserServiceTests(UserServiceTestFixture fixture)
{
  #region GetUserAsync

  [Fact]
  public async Task GetUserAsync_UserExists_ReturnsSuccess()
  {
    var username = "robchen";
    var memberDto = new MemberDto { Id = 0, Username = username };
    fixture.MockRepo.Setup(r => r.GetMemberAsync(username)).ReturnsAsync(memberDto);

    var result = await fixture.UserService.GetUserAsync(username);

    Assert.True(result.IsSuccess);
    Assert.Equal(200, result.StatusCode);
    Assert.Equal(username, result.Data?.Username);
  }

  [Fact]
  public async Task GetUserAsync_UserDoesNotExist_ReturnsFailure()
  {
    var username = "robchen";
    fixture.MockRepo.Setup(r => r.GetMemberAsync(username)).ReturnsAsync((MemberDto?)null);

    var result = await fixture.UserService.GetUserAsync(username);

    Assert.False(result.IsSuccess);
    Assert.Equal(404, result.StatusCode);
    Assert.Null(result.Data?.Username);
  }

  #endregion

  #region GetUsersAsync

  [Fact]
  public async Task GetUsersAsync_AddsPaginationHeaderAndReturnsPagedList()
  {
    var userParams = new UserParams { Username = "bar", Page = 2, PageSize = 1 };
    var users = new List<MemberDto>
    {
      new() { Id = 3, Username = "abarn" },
    };
    var pagedList = new PagedList<MemberDto>(users, count: 3, page: 2, pageSize: 1);
    fixture.MockRepo.Setup(r => r.GetMembersAsync(It.Is<UserParams>(p =>
      p.Username == "bar" && p.Page == 2 && p.PageSize == 1))).ReturnsAsync(pagedList);

    var result = await fixture.UserService.GetUsersAsync(userParams, fixture.HttpContext.Response);

    var member = Assert.Single(result);
    Assert.Equal(3, member.Id);
    Assert.Equal("abarn", member.Username);
    fixture.MockRepo.Verify(r => r.GetMembersAsync(It.Is<UserParams>(p =>
      p.Username == "bar" && p.Page == 2 && p.PageSize == 1)), Times.Once);
    using var header = JsonDocument.Parse(fixture.HttpContext.Response.Headers["Pagination"].ToString());
    Assert.Equal(2, header.RootElement.GetProperty("currentPage").GetInt32());
    Assert.Equal(1, header.RootElement.GetProperty("itemsPerPage").GetInt32());
    Assert.Equal(3, header.RootElement.GetProperty("totalItems").GetInt32());
    Assert.Equal(3, header.RootElement.GetProperty("totalPages").GetInt32());
  }

  #endregion
}
