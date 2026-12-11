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
    var linked = await Register("LinkedUser");
    var second = await Register("SecondUser");
    var firstGuitaristId = await CreateApprovedGuitarist(admin, $"OneToOne-{Guid.NewGuid():N}");
    var secondGuitaristId = await CreateApprovedGuitarist(admin, $"OneToOne-{Guid.NewGuid():N}");
    var linkBody = new { entityType = "Guitarist", entityId = firstGuitaristId, extended = false, linkedAccount = true };
    var secondLinkBody = new { entityType = "Guitarist", entityId = secondGuitaristId, extended = false, linkedAccount = true };
    await Status(await SetVerification(admin, linked.Id, linkBody), HttpStatusCode.OK);
    await Status(await SetVerification(admin, second.Id, linkBody), HttpStatusCode.Conflict);
    await Status(await SetVerification(admin, linked.Id, secondLinkBody), HttpStatusCode.Conflict);

    await InDatabase(async db =>
    {
      var links = await db.UserGuitaristVerifications.Where(v => v.LinkedAccount)
        .ToListAsync(cancellationToken: TestContext.Current.CancellationToken);
      var only = Assert.Single(links);
      Assert.Equal(linked.Id, only.UserId);
      Assert.Equal(firstGuitaristId, only.GuitaristId);
    });
  }

  [Fact]
  public async Task Guitarist_link_and_user_verification_removals_preserve_remaining_authority()
  {
    using var admin = await Member("Administrator", "Admin");
    var user = await Register("AuthorityUser");
    var guitaristId = await CreateApprovedGuitarist(admin, $"Authority-{Guid.NewGuid():N}");
    var linked = new { entityType = "Guitarist", entityId = guitaristId, extended = false, linkedAccount = true };
    var ordinary = new { entityType = "Guitarist", entityId = guitaristId, extended = false, linkedAccount = false };
    await Status(await SetVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await Status(await SetVerification(admin, user.Id, ordinary), HttpStatusCode.OK);
    await Status(await RemoveVerification(admin, user.Id, linked), HttpStatusCode.OK);

    await InDatabase(async db =>
    {
      var row = await db.UserGuitaristVerifications.SingleAsync(v => v.UserId == user.Id && v.GuitaristId == guitaristId,
        cancellationToken: TestContext.Current.CancellationToken);
      Assert.False(row.LinkedAccount);
      Assert.True(row.OrdinaryGrant);
    });

    await Status(await SetVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await Status(await RemoveVerification(admin, user.Id, ordinary), HttpStatusCode.OK);
    await InDatabase(async db =>
    {
      var row = await db.UserGuitaristVerifications.SingleAsync(v => v.UserId == user.Id && v.GuitaristId == guitaristId,
        cancellationToken: TestContext.Current.CancellationToken);
      Assert.True(row.LinkedAccount);
      Assert.False(row.OrdinaryGrant);
    });

    await Status(await RemoveVerification(admin, user.Id, linked), HttpStatusCode.OK);
    await InDatabase(async db =>
      Assert.Null(await db.UserGuitaristVerifications.SingleOrDefaultAsync(v => v.UserId == user.Id && v.GuitaristId == guitaristId,
        cancellationToken: TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Verification_request_reviews_preserve_extended_scope_enforce_link_rules_and_reject_cleanly()
  {
    using var admin = await Member("Administrator", "Admin");
    var scoped = await Register("ScopedRequester");
    var conflicting = await Register("ConflictingRequester");
    var rejected = await Register("RejectedRequester");
    using var rejectedClient = Client((await Login("RejectedRequester")).Token);

    var brandId = await CreateApprovedEntity(admin, "brands", $"RequestBrand-{Guid.NewGuid():N}");
    var luthierId = await CreateApprovedEntity(admin, "luthiers", $"RequestLuthier-{Guid.NewGuid():N}");
    var conflictGuitaristId = await CreateApprovedGuitarist(admin, $"Conflict-{Guid.NewGuid():N}");
    var approvedGuitaristId = await CreateApprovedGuitarist(admin, $"Approved-{Guid.NewGuid():N}");

    await Status(await SetVerification(admin, scoped.Id,
      new { entityType = "Brand", entityId = brandId, extended = true, linkedAccount = false }), HttpStatusCode.OK);
    using var scopedAfterGrant = Client((await Login("ScopedRequester")).Token);
    var brandRequestId = await SubmitVerificationRequest(scopedAfterGrant, "Brand", brandId, "Brand request for preserve check.");
    await Status(await admin.PostAsJsonAsync($"/api/admin/verification-requests/{brandRequestId}", new { approve = true },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    using var scopedAfterBrandApproval = Client((await Login("ScopedRequester")).Token);

    await InDatabase(async db =>
    {
      var grant = await db.UserBrandVerifications.SingleAsync(v => v.UserId == scoped.Id && v.BrandId == brandId,
        cancellationToken: TestContext.Current.CancellationToken);
      Assert.True(grant.Extended);
    });

    await Status(await SetVerification(admin, conflicting.Id,
      new { entityType = "Guitarist", entityId = conflictGuitaristId, extended = false, linkedAccount = true }), HttpStatusCode.OK);
    var conflictRequestId = await SubmitVerificationRequest(scopedAfterBrandApproval, "Guitarist", conflictGuitaristId, "Conflicting link request.");
    await Status(await admin.PostAsJsonAsync($"/api/admin/verification-requests/{conflictRequestId}", new { approve = true },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);

    await InDatabase(async db =>
    {
      var request = await db.VerificationRequests.SingleAsync(r => r.Id == conflictRequestId,
        cancellationToken: TestContext.Current.CancellationToken);
      Assert.Equal(VerificationRequestStatus.Pending, request.Status);
      Assert.Null(await db.UserGuitaristVerifications.SingleOrDefaultAsync(v => v.UserId == scoped.Id && v.GuitaristId == conflictGuitaristId,
        cancellationToken: TestContext.Current.CancellationToken));
    });

    var approvedRequestId = await SubmitVerificationRequest(scopedAfterBrandApproval, "Guitarist", approvedGuitaristId, "Approved link request.");
    await Status(await admin.PostAsJsonAsync($"/api/admin/verification-requests/{approvedRequestId}", new { approve = true },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    using var scopedAfterApproval = Client((await Login("ScopedRequester")).Token);
    await Status(await scopedAfterApproval.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await InDatabase(async db =>
    {
      var grant = await db.UserGuitaristVerifications.SingleAsync(v => v.UserId == scoped.Id && v.GuitaristId == approvedGuitaristId,
        cancellationToken: TestContext.Current.CancellationToken);
      Assert.True(grant.LinkedAccount);
      Assert.False(grant.OrdinaryGrant);
    });

    await Status(await rejectedClient.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    var rejectedRequestId = await SubmitVerificationRequest(rejectedClient, "Luthier", luthierId, "Reject this request.");
    await Status(await admin.PostAsJsonAsync($"/api/admin/verification-requests/{rejectedRequestId}", new { approve = false },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await rejectedClient.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await admin.PostAsJsonAsync($"/api/admin/verification-requests/{rejectedRequestId}", new { approve = true },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await InDatabase(async db =>
    {
      var request = await db.VerificationRequests.SingleAsync(r => r.Id == rejectedRequestId,
        cancellationToken: TestContext.Current.CancellationToken);
      Assert.Equal(VerificationRequestStatus.Rejected, request.Status);
      Assert.False(await db.UserLuthierVerifications.AnyAsync(v => v.UserId == rejected.Id && v.LuthierId == luthierId,
        cancellationToken: TestContext.Current.CancellationToken));
    });
  }

  [Fact]
  public async Task Public_verifications_remain_hidden_until_matching_visibility_is_enabled_and_never_include_proof()
  {
    using var admin = await Member("Administrator", "Admin");
    var user = await Register("VisibilityUser");
    var guitarId = await CreateApprovedEntity(admin, "guitars", $"VisibilityGuitar-{Guid.NewGuid():N}");
    var brandId = await CreateApprovedEntity(admin, "brands", $"VisibilityBrand-{Guid.NewGuid():N}");
    var luthierId = await CreateApprovedEntity(admin, "luthiers", $"VisibilityLuthier-{Guid.NewGuid():N}");
    var guitaristId = await CreateApprovedGuitarist(admin, $"VisibilityGuitarist-{Guid.NewGuid():N}");

    await Status(await SetVerification(admin, user.Id, new { entityType = "Guitar", entityId = guitarId, extended = false, linkedAccount = false }), HttpStatusCode.OK);
    await Status(await SetVerification(admin, user.Id, new { entityType = "Brand", entityId = brandId, extended = false, linkedAccount = false }), HttpStatusCode.OK);
    await Status(await SetVerification(admin, user.Id, new { entityType = "Luthier", entityId = luthierId, extended = false, linkedAccount = false }), HttpStatusCode.OK);
    await Status(await SetVerification(admin, user.Id, new { entityType = "Guitarist", entityId = guitaristId, extended = false, linkedAccount = true }), HttpStatusCode.OK);
    using var member = Client((await Login("VisibilityUser")).Token);

    var hiddenResponse = await Anonymous.GetAsync($"/api/verifications/users/{user.Id}?page=1&pageSize=20",
      cancellationToken: TestContext.Current.CancellationToken);
    var hiddenBody = await hiddenResponse.Content.ReadAsStringAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.True(hiddenResponse.StatusCode == HttpStatusCode.OK, hiddenBody);
    Assert.Equal("[]", hiddenBody.Trim());
    Assert.DoesNotContain("proof", hiddenBody, StringComparison.OrdinalIgnoreCase);

    await Status(await member.PutAsJsonAsync("/api/verifications/visibility",
      new { guitar = false, brand = false, luthier = false, guitarist = true },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    var guitaristOnly = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/verifications/users/{user.Id}?page=1&pageSize=20",
      cancellationToken: TestContext.Current.CancellationToken));
    Assert.Single(guitaristOnly);
    Assert.Equal("Guitarist", guitaristOnly[0].GetProperty("entityType").GetString());

    await Status(await member.PutAsJsonAsync("/api/verifications/visibility",
      new { guitar = false, brand = true, luthier = false, guitarist = true },
      cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    var partial = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/verifications/users/{user.Id}?page=1&pageSize=20",
      cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(2, partial.Length);
    Assert.Contains(partial, row => row.GetProperty("entityType").GetString() == "Brand");
    Assert.Contains(partial, row => row.GetProperty("entityType").GetString() == "Guitarist");

    var partialText = JsonSerializer.Serialize(partial);
    Assert.DoesNotContain("proof", partialText, StringComparison.OrdinalIgnoreCase);
  }

  private static Task<HttpResponseMessage> SetVerification(HttpClient admin, int userId, object body)
    => admin.PutAsJsonAsync($"/api/admin/users/{userId}/verifications", body, TestContext.Current.CancellationToken);

  private static Task<HttpResponseMessage> RemoveVerification(HttpClient admin, int userId, object body)
    => admin.SendAsync(new HttpRequestMessage(HttpMethod.Delete, $"/api/admin/users/{userId}/verifications")
    {
      Content = JsonContent.Create(body)
    }, TestContext.Current.CancellationToken);

  private static async Task<int> SubmitVerificationRequest(HttpClient member, string type, int entityId, string proof)
  {
    var result = await Read<JsonElement>(await member.PostAsJsonAsync("/api/verifications/requests",
      new { entityType = type, entityId, proof }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Created);
    return result.GetInt32();
  }

  private static async Task<int> CreateApprovedEntity(HttpClient admin, string type, string name)
  {
    var created = await Submit(admin, type, Content(name));
    var approved = await Approve(admin, type, created);
    return approved.GetProperty("id").GetInt32();
  }

  private static async Task<int> CreateApprovedGuitarist(HttpClient admin, string name)
  {
    var created = await Submit(admin, "guitarists", new
    {
      name,
      comment = "Integration verification setup.",
      description = "Integration verification setup.",
      websites = Array.Empty<string>(),
      platforms = Array.Empty<object>(),
      guitars = Array.Empty<object>(),
      brandIds = Array.Empty<int>(),
      luthierIds = Array.Empty<int>(),
      pendingGuitars = Array.Empty<object>(),
      brandRevisionIds = Array.Empty<int>(),
      luthierRevisionIds = Array.Empty<int>()
    });
    var approved = await Approve(admin, "guitarists", created);
    return approved.GetProperty("id").GetInt32();
  }
}
