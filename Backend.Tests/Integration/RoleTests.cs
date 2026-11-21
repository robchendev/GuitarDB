using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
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
    await Status(await admin.PostAsync($"/api/admin/edit-roles/Target?roles={Uri.EscapeDataString(roles)}", null, cancellationToken: TestContext.Current.CancellationToken), (HttpStatusCode)status);
    await Status(await target.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken),
      status == 200 ? HttpStatusCode.Unauthorized : HttpStatusCode.OK);
    var fresh = await Login("Target");
    using var next = Client(fresh.Token);
    await Status(await next.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await InDatabase(async db =>
    {
      var actual = await db.UserRoles.Where(r => r.User.UserName == "Target").Select(r => r.Role.Name).ToListAsync(cancellationToken: TestContext.Current.CancellationToken);
      var expected = status != 200 ? new[] { "Normal" } : roles == "Empty" ? [] : roles.Split(',');
      Assert.Equal(expected.Order(), actual.Order());
    });
  }

  [Fact]
  public async Task Removing_and_restoring_roles_does_not_resurrect_old_sessions()
  {
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Target", "Moderator");
    await Status(await admin.PostAsync("/api/admin/edit-roles/Target?roles=Empty", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await moderator.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await admin.PostAsync("/api/admin/edit-roles/Target?roles=Moderator", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await moderator.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    using var replacement = Client((await Login("Target")).Token);
    await Status(await replacement.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
  }

  [Fact]
  public async Task Trusted_and_scoped_publication_do_not_grant_moderation_and_revocation_invalidates_old_sessions()
  {
    var ct = TestContext.Current.CancellationToken;
    using var admin = await Member("Administrator", "Admin");
    using var trusted = await Member("TrustedEditor", "Trusted");
    var editor = await Register("ScopedEditor");
    using var beforeGrant = Client(editor.Token);
    var brand = await Submit(trusted, "brands", Content("Verified brand"));
    Assert.Equal("Committed", brand.GetProperty("status").GetString());
    Assert.Equal("TrustedEditor", brand.GetProperty("updatedBy").GetString());
    var brandId = brand.GetProperty("brandId").GetInt32();
    var otherBrand = (await Submit(trusted, "brands", Content("Other brand"))).GetProperty("brandId").GetInt32();
    await Status(await trusted.GetAsync("/api/revisions/pending", ct), HttpStatusCode.Forbidden);

    var path = $"/api/admin/users/{editor.Id}/verifications";
    var grant = new { entityType = "Brand", entityId = brandId, extended = true };
    await Status(await admin.PutAsJsonAsync(path, grant, ct), HttpStatusCode.OK);
    await Status(await beforeGrant.GetAsync("/api/account/checkAuth", ct), HttpStatusCode.Unauthorized);
    using var covered = Client((await Login("ScopedEditor")).Token);

    var published = await Submit(covered, "guitars", Content("Covered guitar", brandId: brandId));
    Assert.Equal("Committed", published.GetProperty("status").GetString());
    Assert.Equal("ScopedEditor", published.GetProperty("updatedBy").GetString());
    Assert.Equal(1, published.GetProperty("version").GetInt32());
    var guitarId = published.GetProperty("guitarId").GetInt32();
    var moved = await Submit(covered, "guitars", Content("Covered guitar", brandId: otherBrand), guitarId);
    Assert.Equal("Pending", moved.GetProperty("status").GetString());
    var publicGuitar = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", ct));
    Assert.Equal(brandId, publicGuitar.GetProperty("brand").GetProperty("id").GetInt32());

    using var revoke = new HttpRequestMessage(HttpMethod.Delete, path) { Content = JsonContent.Create(grant) };
    await Status(await admin.SendAsync(revoke, ct), HttpStatusCode.OK);
    await Status(await covered.GetAsync("/api/account/checkAuth", ct), HttpStatusCode.Unauthorized);
    using var revoked = Client((await Login("ScopedEditor")).Token);
    var pending = await Submit(revoked, "guitars", Content("After revocation", brandId: brandId));
    Assert.Equal("Pending", pending.GetProperty("status").GetString());
    var queue = await Read<JsonElement[]>(await admin.GetAsync("/api/revisions/pending", ct));
    Assert.Contains(queue, item => item.GetProperty("id").GetInt32() == pending.GetProperty("id").GetInt32());
  }

  [Fact]
  public async Task Admin_cannot_demote_self_even_with_different_username_casing()
  {
    using var admin = await Member("Administrator", "Admin");
    await Status(await admin.PostAsync("/api/admin/edit-roles/ADMINISTRATOR?roles=Moderator", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await admin.GetAsync("/api/admin/users-with-roles", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await InDatabase(async db => Assert.Contains("Admin", await db.UserRoles.Select(r => r.Role.Name).ToListAsync(cancellationToken: TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Admin_can_moderate_but_only_admins_can_edit_roles()
  {
    using var member = await Member();
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var snapshot = await Submit(member, "guitars");
    var id = snapshot.GetProperty("id").GetInt32();
    await Status(await Anonymous.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await member.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await admin.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await moderator.GetAsync("/api/admin/users-with-roles", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await member.PostAsync("/api/admin/edit-roles/Author?roles=Admin", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.PostAsync("/api/admin/edit-roles/Author?roles=Trusted", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await admin.PostAsJsonAsync($"/api/guitars/revisions/{id}/approve",
      new { rowVersion = snapshot.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await member.PostAsync($"/api/revisions/{id}/reject", null, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await InDatabase(async db =>
    {
      Assert.Single(await db.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(Backend.Enums.RevisionStatus.Committed, (await db.RevisionMetadatas.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Status);
      Assert.Equal(5, await db.UserRoles.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
    });
  }
}
