using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class RoleTests : ApiTest
{
  [Theory]
  [InlineData("Admin,Moderator", HttpStatusCode.OK)]
  [InlineData("Moderator", HttpStatusCode.OK)]
  [InlineData("Unknown", HttpStatusCode.BadRequest)]
  [InlineData("Admin,Admin", HttpStatusCode.BadRequest)]
  public async Task Role_edits_preserve_validation_and_invalidate_old_sessions(string roles, HttpStatusCode status)
  {
    using var admin = await Member("Administrator", "Admin");
    using var target = await Member("Target");
    await Status(await EditRoles(admin, await RoleUser(admin, "Target"), roles.Split(',')), status);
    await Status(await target.GetAsync("/api/account/checkAuth", Ct),
      status == HttpStatusCode.OK ? HttpStatusCode.Unauthorized : HttpStatusCode.OK);
    if (status == HttpStatusCode.OK)
    {
      using var refreshed = Client((await Login("Target")).Token);
      await Status(await refreshed.GetAsync("/api/account/checkAuth", Ct), HttpStatusCode.OK);
    }
  }

  [Fact]
  public async Task Only_admins_edit_roles_and_cannot_remove_their_own_admin_role()
  {
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    using var target = await Member("Target");
    var current = await RoleUser(admin, "Target");
    await Status(await EditRoles(moderator, current, "Admin"), HttpStatusCode.Forbidden);
    await Status(await EditRoles(target, current, "Moderator"), HttpStatusCode.Forbidden);
    await Status(await EditRoles(admin, await RoleUser(admin, "Administrator"), "Normal"), HttpStatusCode.BadRequest);
    await Status(await admin.GetAsync("/api/account/checkAuth", Ct), HttpStatusCode.OK);
  }

  [Fact]
  public async Task Moderators_manage_ordinary_account_controls_but_admins_protect_staff_targets()
  {
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    using var author = await Member();
    var ordinary = Assert.Single(await Read<UserControlsDto[]>(await moderator.GetAsync("/api/moderation/users?username=Author", Ct)));
    var revoke = new UserControlsInput(false, true, false, true, false, ordinary.ConcurrencyStamp);
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/users/{ordinary.Id}", revoke, Ct), HttpStatusCode.OK);
    await Status(await author.GetAsync("/api/account/checkAuth", Ct), HttpStatusCode.OK);
    var permissions = await Read<ContributionPermissionsDto>(await author.GetAsync("/api/moderation/permissions", Ct));
    Assert.False(permissions.CanEdit);
    Assert.True(permissions.CanVote);
    Assert.False(permissions.CanReview);
    var staff = Assert.Single(await Read<UserControlsDto[]>(await moderator.GetAsync("/api/moderation/users?username=Reviewer", Ct)));
    var staffInput = new UserControlsInput(true, false, true, true, true, staff.ConcurrencyStamp);
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/users/{staff.Id}", staffInput, Ct), HttpStatusCode.Forbidden);
    await Status(await admin.PutAsJsonAsync($"/api/moderation/users/{staff.Id}", staffInput, Ct), HttpStatusCode.OK);
    Assert.Equal(2, (await Read<JsonElement[]>(await admin.GetAsync("/api/moderation/audit", Ct))).Length);
  }

  [Fact]
  public async Task Identity_display_updates_preserve_account_control_concurrency_without_ending_the_session()
  {
    using var moderator = await Member("Reviewer", "Moderator");
    using var owner = await Member();
    var before = Assert.Single(await Read<UserControlsDto[]>(await moderator.GetAsync("/api/moderation/users?username=Author", Ct)));
    await Status(await owner.PutAsJsonAsync("/api/guitarist-links/visibility", new { showUsername = true }, Ct), HttpStatusCode.OK);
    await Status(await owner.GetAsync("/api/account/checkAuth", Ct), HttpStatusCode.OK);
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/users/{before.Id}",
      new UserControlsInput(false, true, true, true, true, before.ConcurrencyStamp), Ct), HttpStatusCode.Conflict);
    var current = Assert.Single(await Read<UserControlsDto[]>(await moderator.GetAsync("/api/moderation/users?username=Author", Ct)));
    Assert.True(current.CanEdit);
    Assert.NotEqual(before.ConcurrencyStamp, current.ConcurrencyStamp);
  }

  [Fact]
  public async Task Guitarist_links_are_one_to_one_identity_only_and_disclosed_only_with_owner_opt_in()
  {
    using var admin = await Member("Administrator", "Admin");
    using var owner = await Member("Owner");
    using var other = await Member("Other");
    var guitarist = await Submit(owner, "guitarists", Content("An artist"));
    var guitaristId = guitarist.GetProperty("guitaristId").GetInt32();
    var user = await RoleUser(admin, "Owner");
    await Status(await admin.PutAsJsonAsync($"/api/guitarist-links/users/{user.Id}", new { guitaristId }, Ct), HttpStatusCode.OK);
    var otherUser = await RoleUser(admin, "Other");
    await Status(await admin.PutAsJsonAsync($"/api/guitarist-links/users/{otherUser.Id}", new { guitaristId }, Ct), HttpStatusCode.Conflict);
    var hidden = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitarists/{guitaristId}", Ct));
    Assert.False(hidden.TryGetProperty("linkedUsername", out _));
    await Status(await owner.PutAsJsonAsync("/api/guitarist-links/visibility", new { showUsername = true }, Ct), HttpStatusCode.OK);
    var disclosed = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitarists/{guitaristId}", Ct));
    Assert.Equal("Owner", disclosed.GetProperty("linkedUsername").GetString());
    await Status(await owner.PutAsJsonAsync("/api/guitarist-links/visibility", new { showUsername = false }, Ct), HttpStatusCode.OK);
    Assert.False((await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitarists/{guitaristId}", Ct))).TryGetProperty("linkedUsername", out _));
    var entityLock = await Read<EntityLockDto>(await Anonymous.GetAsync($"/api/moderation/entities/Guitarist/{guitaristId}", Ct));
    await Status(await admin.PutAsJsonAsync($"/api/moderation/entities/Guitarist/{guitaristId}",
      entityLock with { IsLocked = true }, Ct), HttpStatusCode.OK);
    Assert.False((await owner.PostAsJsonAsync($"/api/guitarists/{guitaristId}/revisions",
      Content("Linked owner correction"), Ct)).IsSuccessStatusCode);
    await Status(await admin.DeleteAsync($"/api/guitarist-links/users/{user.Id}/{guitaristId}", Ct), HttpStatusCode.OK);
    await InDatabase(async db => Assert.Empty(await db.GuitaristAccountLinks.ToListAsync(Ct)));
  }

  [Fact]
  public async Task Guitarist_identity_requests_keep_proof_private_and_require_staff_approval()
  {
    using var admin = await Member("Administrator", "Admin");
    using var owner = await Member("Owner");
    using var moderator = await Member("Reviewer", "Moderator");
    var guitaristId = (await Submit(owner, "guitarists", Content("Requested artist"))).GetProperty("guitaristId").GetInt32();
    var id = await Read<int>(await owner.PostAsJsonAsync("/api/guitarist-links/requests",
      new { guitaristId, proof = "Private identity proof" }, Ct), HttpStatusCode.Created);
    await Status(await owner.GetAsync("/api/guitarist-links/requests", Ct), HttpStatusCode.Forbidden);
    var request = Assert.Single(await Read<GuitaristLinkRequestDto[]>(await admin.GetAsync("/api/guitarist-links/requests", Ct)));
    Assert.Equal("Private identity proof", request.Proof);
    await Status(await moderator.PatchAsJsonAsync($"/api/guitarist-links/requests/{id}",
      new { approve = true, request.RowVersion }, Ct), HttpStatusCode.Forbidden);
    await Status(await admin.PatchAsJsonAsync($"/api/guitarist-links/requests/{id}",
      new { approve = true, request.RowVersion }, Ct), HttpStatusCode.OK);
    Assert.Equal(guitaristId, (await Read<JsonElement>(await owner.GetAsync("/api/guitarist-links/mine", Ct)))
      .GetProperty("link").GetProperty("guitaristId").GetInt32());
    var publicEntry = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitarists/{guitaristId}", Ct));
    Assert.False(publicEntry.TryGetProperty("linkedUsername", out _));
    Assert.DoesNotContain("Private identity proof", publicEntry.GetRawText());
  }

  private static CancellationToken Ct => TestContext.Current.CancellationToken;
}
