using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Enums;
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
    await Status(await EditRoles(admin, await RoleUser(admin, "Target"), roles), (HttpStatusCode)status);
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
    var opened = await RoleUser(admin, "Target");
    await Status(await EditRoles(admin, opened, "Empty"), HttpStatusCode.OK);
    await Status(await moderator.GetAsync("/api/revisions/pending", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await EditRoles(admin, opened, "Moderator"), HttpStatusCode.Conflict);
    var refreshed = await RoleUser(admin, "Target");
    Assert.Empty(refreshed.Roles);
    await Status(await EditRoles(admin, refreshed, "Moderator"), HttpStatusCode.OK);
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
    var self = await RoleUser(admin, "Administrator");
    self.Username = "ADMINISTRATOR";
    await Status(await EditRoles(admin, self, "Moderator"), HttpStatusCode.BadRequest);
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
    var author = await RoleUser(admin, "Author");
    await Status(await EditRoles(member, author, "Admin"), HttpStatusCode.Forbidden);
    await Status(await EditRoles(moderator, author, "Trusted"), HttpStatusCode.Forbidden);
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

  [Fact]
  public async Task Guitarist_links_are_one_to_one_and_keep_existing_link()
  {
    using var admin = await Member("Administrator", "Admin");
    var (linked, second) = (await Register("LinkedUser"), await Register("SecondUser"));
    var (firstId, secondId) = (await CreateGuitarist(admin, "LinkA"), await CreateGuitarist(admin, "LinkB"));

    await Status(await SetVerification(admin, linked.Id, Grant("Guitarist", firstId, linked: true)), HttpStatusCode.OK);
    await Status(await SetVerification(admin, second.Id, Grant("Guitarist", firstId, linked: true)), HttpStatusCode.Conflict);
    await Status(await SetVerification(admin, linked.Id, Grant("Guitarist", secondId, linked: true)), HttpStatusCode.Conflict);

    await InDatabase(async db =>
    {
      var only = Assert.Single(await db.UserGuitaristVerifications.Where(v => v.LinkedAccount).ToListAsync(Ct));
      Assert.Equal((linked.Id, firstId), (only.UserId, only.GuitaristId));
    });
  }

  [Fact]
  public async Task Guitarist_link_and_user_verification_removals_preserve_remaining_authority()
  {
    using var admin = await Member("Administrator", "Admin");
    var user = await Register("AuthorityUser");
    var guitaristId = await CreateGuitarist(admin, "Authority");
    var (linked, ordinary) = (Grant("Guitarist", guitaristId, linked: true), Grant("Guitarist", guitaristId));

    await Status(await SetVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await Status(await SetVerification(admin, user.Id, ordinary), HttpStatusCode.OK);
    await Status(await RemoveVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await AssertGuitaristFlags(user.Id, guitaristId, linked: false, ordinary: true);

    await Status(await SetVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await Status(await RemoveVerification(admin, user.Id, ordinary), HttpStatusCode.OK);
    await AssertGuitaristFlags(user.Id, guitaristId, linked: true, ordinary: false);

    await Status(await RemoveVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await InDatabase(async db =>
      Assert.Null(await db.UserGuitaristVerifications.SingleOrDefaultAsync(v => v.UserId == user.Id && v.GuitaristId == guitaristId, Ct)));
  }

  [Fact]
  public async Task Verification_request_reviews_preserve_extended_scope_enforce_link_rules_and_reject_cleanly()
  {
    using var admin = await Member("Administrator", "Admin");
    var (scoped, conflicting, rejected) = (await Register("ScopedRequester"), await Register("ConflictingRequester"), await Register("RejectedRequester"));
    var (brandId, luthierId) = (await CreateEntity(admin, "brands", "ReqBrand"), await CreateEntity(admin, "luthiers", "ReqLuthier"));
    var (conflictId, approvedId) = (await CreateGuitarist(admin, "Conflict"), await CreateGuitarist(admin, "Approved"));

    await Status(await SetVerification(admin, scoped.Id, Grant("Brand", brandId, extended: true)), HttpStatusCode.OK);
    using var scopedClient = Client((await Login("ScopedRequester")).Token);
    var brandReq = await SubmitRequest(scopedClient, "Brand", brandId);
    await Status(await Review(admin, brandReq, true), HttpStatusCode.OK);
    await InDatabase(async db =>
      Assert.True((await db.UserBrandVerifications.SingleAsync(v => v.UserId == scoped.Id && v.BrandId == brandId, Ct)).Extended));

    using var scopedAfterBrand = Client((await Login("ScopedRequester")).Token);
    await Status(await SetVerification(admin, conflicting.Id, Grant("Guitarist", conflictId, linked: true)), HttpStatusCode.OK);
    var conflictReq = await SubmitRequest(scopedAfterBrand, "Guitarist", conflictId);
    await Status(await Review(admin, conflictReq, true), HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      Assert.Equal(VerificationRequestStatus.Pending, (await db.VerificationRequests.SingleAsync(r => r.Id == conflictReq, Ct)).Status);
      Assert.Null(await db.UserGuitaristVerifications.SingleOrDefaultAsync(v => v.UserId == scoped.Id && v.GuitaristId == conflictId, Ct));
    });

    var approvedReq = await SubmitRequest(scopedAfterBrand, "Guitarist", approvedId);
    await Status(await Review(admin, approvedReq, true), HttpStatusCode.OK);
    await AssertGuitaristFlags(scoped.Id, approvedId, linked: true, ordinary: false);

    using var rejectedClient = Client((await Login("RejectedRequester")).Token);
    var rejectedReq = await SubmitRequest(rejectedClient, "Luthier", luthierId);
    await Status(await Review(admin, rejectedReq, false), HttpStatusCode.OK);
    await Status(await rejectedClient.GetAsync("/api/account/checkAuth", Ct), HttpStatusCode.OK);
    await Status(await Review(admin, rejectedReq, true), HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      Assert.Equal(VerificationRequestStatus.Rejected, (await db.VerificationRequests.SingleAsync(r => r.Id == rejectedReq, Ct)).Status);
      Assert.False(await db.UserLuthierVerifications.AnyAsync(v => v.UserId == rejected.Id && v.LuthierId == luthierId, Ct));
    });
  }

  [Fact]
  public async Task Public_verifications_remain_hidden_until_matching_visibility_is_enabled_and_never_include_proof()
  {
    using var admin = await Member("Administrator", "Admin");
    var user = await Register("VisibilityUser");
    var (guitarId, brandId, luthierId) = (await CreateEntity(admin, "guitars", "VisG"), await CreateEntity(admin, "brands", "VisB"), await CreateEntity(admin, "luthiers", "VisL"));
    var guitaristId = await CreateGuitarist(admin, "VisP");

    foreach (var grant in new[] { Grant("Guitar", guitarId), Grant("Brand", brandId), Grant("Luthier", luthierId), Grant("Guitarist", guitaristId, linked: true) })
      await Status(await SetVerification(admin, user.Id, grant), HttpStatusCode.OK);

    var hiddenBody = await (await Anonymous.GetAsync($"/api/verifications/users/{user.Id}?page=1&pageSize=20", Ct)).Content.ReadAsStringAsync(Ct);
    Assert.Equal("[]", hiddenBody.Trim());

    using var member = Client((await Login("VisibilityUser")).Token);
    await Status(await member.PutAsJsonAsync("/api/verifications/visibility", new { guitar = false, brand = false, luthier = false, guitarist = true }, Ct), HttpStatusCode.OK);
    var guitaristOnly = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/verifications/users/{user.Id}?page=1&pageSize=20", Ct));
    Assert.Equal("Guitarist", Assert.Single(guitaristOnly).GetProperty("entityType").GetString());

    await Status(await member.PutAsJsonAsync("/api/verifications/visibility", new { guitar = false, brand = true, luthier = false, guitarist = true }, Ct), HttpStatusCode.OK);
    var partial = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/verifications/users/{user.Id}?page=1&pageSize=20", Ct));
    Assert.Equal(
      ["Brand", "Guitarist"],
      partial.Select(r => r.GetProperty("entityType").GetString()!).OrderBy(x => x).ToArray()
    );
    Assert.DoesNotContain("proof", JsonSerializer.Serialize(partial), StringComparison.OrdinalIgnoreCase);
  }

  private static CancellationToken Ct => TestContext.Current.CancellationToken;
  private static object Grant(string entityType, int entityId, bool extended = false, bool linked = false)
    => new { entityType, entityId, extended, linkedAccount = linked };
  private static Task<HttpResponseMessage> SetVerification(HttpClient admin, int userId, object body)
    => admin.PutAsJsonAsync($"/api/admin/users/{userId}/verifications", body, Ct);
  private static Task<HttpResponseMessage> RemoveVerification(HttpClient admin, int userId, object body)
    => admin.SendAsync(new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/users/{userId}/verifications") { Content = JsonContent.Create(body) }, Ct);
  private static Task<HttpResponseMessage> Review(HttpClient admin, int requestId, bool approve)
    => admin.PostAsJsonAsync($"/api/admin/verification-requests/{requestId}", new { approve }, Ct);
  private static async Task<int> SubmitRequest(HttpClient member, string entityType, int entityId)
    => (await Read<JsonElement>(await member.PostAsJsonAsync("/api/verifications/requests", new { entityType, entityId, proof = "Public proof link." }, Ct), HttpStatusCode.Created)).GetInt32();
  private static async Task<int> CreateEntity(HttpClient admin, string type, string prefix)
    => (await Approve(admin, type, await Submit(admin, type, Content($"{prefix}-{Guid.NewGuid():N}")))).GetProperty("id").GetInt32();
  private static async Task<int> CreateGuitarist(HttpClient admin, string prefix)
    => (await Approve(admin, "guitarists", await Submit(admin, "guitarists", new
    {
      name = $"{prefix}-{Guid.NewGuid():N}",
      comment = "Test",
      description = "Test",
      websites = Array.Empty<string>(),
      platforms = Array.Empty<object>(),
      guitars = Array.Empty<object>(),
      brands = Array.Empty<object>(),
      luthiers = Array.Empty<object>(),
      pendingGuitars = Array.Empty<object>(),
      pendingBrands = Array.Empty<object>(),
      pendingLuthiers = Array.Empty<object>()
    }))).GetProperty("id").GetInt32();
  private Task AssertGuitaristFlags(int userId, int guitaristId, bool linked, bool ordinary) => InDatabase(async db =>
  {
    var row = await db.UserGuitaristVerifications.SingleAsync(v => v.UserId == userId && v.GuitaristId == guitaristId, Ct);
    Assert.Equal((linked, ordinary), (row.LinkedAccount, row.OrdinaryGrant));
  });
}
