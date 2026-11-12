using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using Backend.DTOs;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Tests.Integration;

public sealed class AccountTests : ApiTest
{
  [Fact]
  public async Task Registration_and_case_insensitive_login_issue_usable_sessions_without_duplicate_accounts()
  {
    var registered = await Register("New-member");
    Assert.Equal("New-member", registered.Username);
    using var client = Client(registered.Token);
    await Status(await client.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    var loggedIn = await Login("NEW-MEMBER");
    Assert.Equal(registered.Id, loggedIn.Id);
    await Status(await Anonymous.PostAsJsonAsync("/api/account/register",
      new { username = "new-MEMBER", password = Password, confirmPassword = Password }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db => Assert.Equal(1, await db.Users.CountAsync(cancellationToken: TestContext.Current.CancellationToken)));
  }

  [Theory]
  [InlineData("", Password, Password)]
  [InlineData("ab", Password, Password)]
  [InlineData("username-is-too-long-123", Password, Password)]
  [InlineData("invalid_name", Password, Password)]
  [InlineData("Valid", "short", "short")]
  [InlineData("Valid", "alllowercase", "alllowercase")]
  [InlineData("Valid", Password, "Mismatch-password-42")]
  public async Task Invalid_registration_is_actionable_and_does_not_create_an_account(string username, string password, string confirmPassword)
  {
    var response = await Anonymous.PostAsJsonAsync("/api/account/register", new { username, password, confirmPassword }, cancellationToken: TestContext.Current.CancellationToken);
    await Status(response, HttpStatusCode.BadRequest);
    Assert.False(string.IsNullOrWhiteSpace(await response.Content.ReadAsStringAsync(cancellationToken: TestContext.Current.CancellationToken)));
    await InDatabase(async db => Assert.Empty(await db.Users.ToListAsync(cancellationToken: TestContext.Current.CancellationToken)));
  }

  [Theory]
  [InlineData("Unknown", Password, 401)]
  [InlineData("Author", "Wrong-password-42", 401)]
  [InlineData("", Password, 400)]
  public async Task Invalid_login_never_grants_access(string username, string password, int status)
  {
    await Register();
    await Status(await Anonymous.PostAsJsonAsync("/api/account/login", new { username, password }, cancellationToken: TestContext.Current.CancellationToken), (HttpStatusCode)status);
    await Status(await Anonymous.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
  }

  [Theory]
  [InlineData("Wrong-current-42", "Replacement-password-42", "Replacement-password-42")]
  [InlineData(Password, Password, Password)]
  [InlineData(Password, "Replacement-password-42", "Different-password-42")]
  [InlineData(Password, "alllowercase", "alllowercase")]
  public async Task Failed_password_change_preserves_password_stamp_and_existing_session(string currentPassword, string newPassword, string confirmNewPassword)
  {
    using var author = await Member();
    string? hash = null;
    string? stamp = null;
    await InDatabase(async db => { var u = await db.Users.SingleAsync(cancellationToken: TestContext.Current.CancellationToken); hash = u.PasswordHash; stamp = u.SecurityStamp; });
    await Status(await author.PostAsJsonAsync("/api/account/change-password",
      new { currentPassword, newPassword, confirmNewPassword }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      var u = await db.Users.SingleAsync(cancellationToken: TestContext.Current.CancellationToken);
      Assert.Equal(hash, u.PasswordHash);
      Assert.Equal(stamp, u.SecurityStamp);
    });
    await Login("Author");
    await Status(await author.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
  }

  [Fact]
  public async Task Password_change_revokes_old_session_and_replacement_can_authenticate()
  {
    using var author = await Member();
    var replacement = await Read<UserDto>(await author.PostAsJsonAsync("/api/account/change-password",
      new { currentPassword = Password, newPassword = "Replacement-password-42", confirmNewPassword = "Replacement-password-42" }, cancellationToken: TestContext.Current.CancellationToken));
    await Status(await author.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    using var next = Client(replacement.Token);
    await Status(await next.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await Anonymous.PostAsJsonAsync("/api/account/login", new { username = "Author", password = Password }, cancellationToken: TestContext.Current.CancellationToken),
      HttpStatusCode.Unauthorized);
    await Login("Author", "Replacement-password-42");
  }

  [Theory]
  [InlineData(-6, 400)]
  [InlineData(-7, 200)]
  [InlineData(-8, 200)]
  public async Task Username_cooldown_enforces_the_seven_day_boundary(int days, int status)
  {
    using var author = await Member();
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(cancellationToken: TestContext.Current.CancellationToken);
      user.UsernameUpdatedAt = DateTime.UtcNow.AddDays(days);
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    });
    var response = await author.PostAsJsonAsync("/api/account/change-username", new { newUsername = "Renamed", password = Password }, cancellationToken: TestContext.Current.CancellationToken);
    await Status(response, (HttpStatusCode)status);
    await InDatabase(async db => Assert.Equal(status == 200 ? "Renamed" : "Author", (await db.Users.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).UserName));
    if (status == 200)
    {
      var replacement = await Read<UserDto>(response);
      using var next = Client(replacement.Token);
      await Status(await author.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
      await Status(await next.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
      await Status(await next.PostAsJsonAsync("/api/account/change-username", new { newUsername = "Again", password = Password }, cancellationToken: TestContext.Current.CancellationToken),
        HttpStatusCode.BadRequest);
      await Login("RENAMED");
    }
  }

  [Theory]
  [InlineData("Taken", Password)]
  [InlineData("TAKEN", Password)]
  [InlineData("Author", Password)]
  [InlineData("bad_name", Password)]
  [InlineData("Renamed", "Wrong-password-42")]
  public async Task Invalid_username_change_keeps_account_and_token_unchanged(string newUsername, string password)
  {
    using var author = await Member();
    await Register("Taken");
    await Status(await author.PostAsJsonAsync("/api/account/change-username", new { newUsername, password }, cancellationToken: TestContext.Current.CancellationToken),
      HttpStatusCode.BadRequest);
    await Login("Author");
    await Status(await author.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await InDatabase(async db => Assert.Null((await db.Users.SingleAsync(u => u.UserName == "Author", cancellationToken: TestContext.Current.CancellationToken)).UsernameUpdatedAt));
  }

  [Theory]
  [InlineData("bad-token")]
  [InlineData("unsigned")]
  [InlineData("expired")]
  [InlineData("stale-stamp")]
  [InlineData("missing-stamp")]
  [InlineData("unknown-user")]
  [InlineData("forged-role")]
  [InlineData("wrong-key")]
  public async Task Invalid_sessions_are_refused_by_real_bearer_authentication(string kind)
  {
    var user = await Register();
    var handler = new JwtSecurityTokenHandler();
    var original = handler.ReadJwtToken(user.Token);
    var claims = original.Claims.Where(c => c.Type is not ("exp" or "nbf" or "iat")).ToList();
    if (kind is "stale-stamp" or "missing-stamp")
    {
      claims.RemoveAll(c => c.Type == "security_stamp");
      if (kind == "stale-stamp") claims.Add(new Claim("security_stamp", "stale"));
    }
    if (kind == "unknown-user")
    {
      claims.RemoveAll(c => c.Type == "nameid");
      claims.Add(new Claim("nameid", int.MaxValue.ToString()));
    }
    if (kind == "forged-role") claims.Add(new Claim("role", "Admin"));
    var signingKey = kind == "wrong-key" ? new string('x', 96) : ApiFactory.SigningKey;
    var token = new JwtSecurityToken(claims: claims,
      notBefore: DateTime.UtcNow.AddDays(-2),
      expires: kind == "expired" ? DateTime.UtcNow.AddDays(-1) : DateTime.UtcNow.AddDays(1),
      signingCredentials: kind == "unsigned" ? null : new SigningCredentials(
        new SymmetricSecurityKey(Encoding.UTF8.GetBytes(signingKey)), SecurityAlgorithms.HmacSha512));
    using var client = Client(kind == "bad-token" ? "bad-token" : handler.WriteToken(token));
    await Status(await client.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
  }

  [Fact]
  public async Task Issued_session_remains_usable_on_day_six_but_not_after_the_seven_day_window()
  {
    var user = await Register();
    var now = DateTime.UtcNow.AddDays(6);
    var options = Factory.Services.GetRequiredService<IOptionsMonitor<JwtBearerOptions>>().Get("Bearer");
    options.TokenValidationParameters.LifetimeValidator = (notBefore, expires, _, _) =>
      notBefore <= now && expires > now;
    using var client = Client(user.Token);
    await Status(await client.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    now = DateTime.UtcNow.AddDays(7).AddMinutes(1);
    await Status(await client.GetAsync("/api/account/checkAuth", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
  }
}
