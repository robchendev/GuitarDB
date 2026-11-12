using System.Net;
using System.Net.Http.Json;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class RoleTests : ApiTest
{
  [Theory]
  [InlineData("Admin,Moderator", 200)]
  [InlineData("Moderator", 200)]
  [InlineData("Empty", 200)]
  [InlineData("", 400)]
  [InlineData("Owner", 400)]
  [InlineData("Admin,Moderator,Owner", 400)]
  public async Task Role_edits_enforce_allowed_roles_and_invalidate_old_tokens(string roles, int status)
  {
    using var admin = await Member("Administrator", "Admin");
    using var target = await Member("Target");
    await Status(await admin.PostAsync($"/api/admin/edit-roles/Target?roles={Uri.EscapeDataString(roles)}", null), (HttpStatusCode)status);
    await Status(await target.GetAsync("/api/account/checkAuth"),
      status == 200 ? HttpStatusCode.Unauthorized : HttpStatusCode.OK);
    var fresh = await Login("Target");
    using var next = Client(fresh.Token);
    await Status(await next.GetAsync("/api/account/checkAuth"), HttpStatusCode.OK);
    await InDatabase(async db =>
    {
      var actual = await db.UserRoles.Where(r => r.User.UserName == "Target").Select(r => r.Role.Name).ToListAsync();
      var expected = status != 200 || roles == "Empty" ? [] : roles.Split(',');
      Assert.Equal(expected.Order(), actual.Order());
    });
  }

  [Fact]
  public async Task Removing_and_restoring_roles_does_not_resurrect_old_sessions()
  {
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Target", "Moderator");
    await Status(await admin.PostAsync("/api/admin/edit-roles/Target?roles=Empty", null), HttpStatusCode.OK);
    await Status(await moderator.GetAsync("/api/revisions/pending"), HttpStatusCode.Unauthorized);
    await Status(await admin.PostAsync("/api/admin/edit-roles/Target?roles=Moderator", null), HttpStatusCode.OK);
    await Status(await moderator.GetAsync("/api/revisions/pending"), HttpStatusCode.Unauthorized);
    using var replacement = Client((await Login("Target")).Token);
    await Status(await replacement.GetAsync("/api/revisions/pending"), HttpStatusCode.OK);
  }

  [Fact]
  public async Task Admin_cannot_demote_self_even_with_different_username_casing()
  {
    using var admin = await Member("Administrator", "Admin");
    await Status(await admin.PostAsync("/api/admin/edit-roles/ADMINISTRATOR?roles=Moderator", null), HttpStatusCode.BadRequest);
    await Status(await admin.GetAsync("/api/admin/users-with-roles"), HttpStatusCode.OK);
    await InDatabase(async db => Assert.Equal("Admin", (await db.UserRoles.Include(r => r.Role).SingleAsync()).Role.Name));
  }

  [Fact]
  public async Task Admin_and_moderator_are_distinct_pipeline_policies_and_forbidden_calls_do_not_write()
  {
    using var member = await Member();
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var snapshot = await Submit(member, "guitars");
    var id = snapshot.GetProperty("id").GetInt32();
    await Status(await Anonymous.GetAsync("/api/revisions/pending"), HttpStatusCode.Unauthorized);
    await Status(await member.GetAsync("/api/revisions/pending"), HttpStatusCode.Forbidden);
    await Status(await admin.GetAsync("/api/revisions/pending"), HttpStatusCode.Forbidden);
    await Status(await moderator.GetAsync("/api/admin/users-with-roles"), HttpStatusCode.Forbidden);
    await Status(await member.PostAsync("/api/admin/edit-roles/Author?roles=Admin", null), HttpStatusCode.Forbidden);
    await Status(await admin.PostAsJsonAsync($"/api/guitars/revisions/{id}/approve",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }), HttpStatusCode.Forbidden);
    await Status(await member.PostAsync($"/api/revisions/{id}/reject", null), HttpStatusCode.Forbidden);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.Guitars.ToListAsync());
      Assert.Equal(Backend.Enums.RevisionStatus.Pending, (await db.RevisionMetadatas.SingleAsync()).Status);
      Assert.Equal(2, await db.UserRoles.CountAsync());
    });
  }
}
