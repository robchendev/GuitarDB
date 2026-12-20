using System.Collections.Concurrent;
using System.Net;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Json;
using Backend.DTOs;
using Backend.Entities;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Backend.RateLimiting;
using Backend.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace Backend.Tests.Integration;

public sealed class AccountRecoveryTests : ApiTest
{
  private readonly CapturedEmail delivery = new();
  private readonly RecoveryClock clock = new();

  protected override void ConfigureServices(IServiceCollection services)
  {
    services.AddSingleton(new SignUpOptions(new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
    {
      ["Authentication:PublicOrigin"] = "https://guitardb.example.test",
      ["Authentication:Resend:ApiKey"] = "test-only",
      ["Authentication:Resend:From"] = "accounts@example.test"
    }).Build()));
    services.AddSingleton<TimeProvider>(clock);
    services.AddHttpClient<RegistrationEmail>().ConfigurePrimaryHttpMessageHandler(() => delivery);
  }

  [Fact]
  public async Task Recovery_replaces_the_password_once_revokes_sessions_and_does_not_sign_in()
  {
    var account = await Register();
    using var previousSession = Client(account.Token);
    await Forgot("AUTHOR@example.test");
    var message = Assert.Single(delivery.Messages);
    Assert.Equal("Author@example.test", message.To);
    Assert.Equal("Reset your GuitarDB password", message.Subject);
    var (id, token) = ReadReset(message);
    Assert.Equal(account.Id, id);
    Assert.Contains("expires in 30 minutes", message.Text);
    Assert.True(await Read<bool>(await Reset(id, token)));
    await Status(await Anonymous.GetAsync("/api/account/checkAuth", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await previousSession.GetAsync("/api/account/checkAuth", TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await Reset(id, token), HttpStatusCode.BadRequest);
    await Status(await Anonymous.PostAsJsonAsync("/api/account/login", new { username = "Author", password = Password },
      TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    var replacement = await Login("Author", "Replacement-password-42");
    using var next = Client(replacement.Token);
    await Status(await next.GetAsync("/api/account/checkAuth", TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(TestContext.Current.CancellationToken);
      Assert.Equal(user.Id, user.UpdatedById);
      Assert.Equal("Author@example.test", user.Email);
      Assert.True(user.EmailConfirmed);
    });
  }

  [Theory]
  [InlineData("tampered")]
  [InlineData("wrong-user")]
  [InlineData("expired")]
  [InlineData("weak-password")]
  [InlineData("mismatch")]
  public async Task Invalid_recovery_preserves_the_password_and_session(string kind)
  {
    var account = await Register();
    using var session = Client(account.Token);
    await Forgot("Author@example.test");
    var (id, token) = ReadReset(Assert.Single(delivery.Messages));
    if (kind == "wrong-user") id = (await Register("Other")).Id;
    if (kind == "tampered") token += "invalid";
    var password = kind == "weak-password" ? "alllowercase" : "Replacement-password-42";
    var confirm = kind == "mismatch" ? "Different-password-42" : password;
    if (kind == "expired")
    {
      await using var expired = Factory.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        services.Configure<DataProtectionTokenProviderOptions>(options => options.TokenLifespan = TimeSpan.FromMinutes(-1))));
      using var client = expired.CreateClient();
      await Status(await Reset(id, token, password, confirm, client), HttpStatusCode.BadRequest);
    }
    else
      await Status(await Reset(id, token, password, confirm), HttpStatusCode.BadRequest);
    await Login("Author");
    await Status(await session.GetAsync("/api/account/checkAuth", TestContext.Current.CancellationToken), HttpStatusCode.OK);
  }

  [Fact]
  public async Task Concurrent_redemption_only_commits_one_new_password()
  {
    var account = await Register();
    await Forgot("Author@example.test");
    var (_, token) = ReadReset(Assert.Single(delivery.Messages));
    var responses = await Task.WhenAll(
      Reset(account.Id, token, "First-password-42", "First-password-42"),
      Reset(account.Id, token, "Second-password-42", "Second-password-42"));
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.BadRequest);
    await Login("Author", responses[0].IsSuccessStatusCode ? "First-password-42" : "Second-password-42");
  }

  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task Google_only_and_unverified_accounts_cannot_gain_a_password_even_with_a_valid_token(bool confirmed)
  {
    int id;
    string token;
    using (var scope = Factory.Services.CreateScope())
    {
      var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
      var user = new User { UserName = "Google-member", Email = "Owner@example.test", EmailConfirmed = confirmed };
      Assert.True((await users.CreateAsync(user)).Succeeded);
      Assert.True((await users.AddLoginAsync(user,
        new UserLoginInfo(IdentityServiceExtensions.GoogleScheme, "google-subject", "Google"))).Succeeded);
      id = user.Id;
      token = await users.GeneratePasswordResetTokenAsync(user);
    }
    await Forgot("OWNER@example.test");
    if (confirmed)
    {
      var message = Assert.Single(delivery.Messages);
      Assert.Equal("Owner@example.test", message.To);
      Assert.Contains("Sign in with Google", message.Text);
      Assert.DoesNotContain("reset-password#", message.Text);
    }
    else
      Assert.Empty(delivery.Messages);
    await Status(await Reset(id, token), HttpStatusCode.BadRequest);
    await InDatabase(async db => Assert.Null((await db.Users.SingleAsync(TestContext.Current.CancellationToken)).PasswordHash));
    if (!confirmed) return;
    using var serviceScope = Factory.Services.CreateScope();
    var google = new ClaimsPrincipal(new ClaimsIdentity([new Claim("sub", "google-subject")], "test"));
    var result = await serviceScope.ServiceProvider.GetRequiredService<IAccountService>()
      .CompleteGoogleAsync(google, new CompleteGoogleDto());
    Assert.True(result.IsSuccess);
    Assert.Equal(id, result.Data?.User?.Id);
    using var session = Client(Assert.IsType<UserDto>(result.Data?.User).Token);
    await Status(await session.GetAsync("/api/account/checkAuth", TestContext.Current.CancellationToken), HttpStatusCode.OK);
  }

  [Fact]
  public async Task Forgot_password_is_generic_for_unknown_unverified_throttled_and_failed_delivery()
  {
    await Register();
    await InDatabase(async db =>
    {
      db.Users.Add(new User
      {
        UserName = "Unverified",
        NormalizedUserName = "UNVERIFIED",
        Email = "unverified@example.test",
        NormalizedEmail = "UNVERIFIED@EXAMPLE.TEST"
      });
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    await Forgot("unknown@example.test");
    await Forgot("unverified@example.test");
    Assert.Empty(delivery.Messages);
    delivery.Status = HttpStatusCode.ServiceUnavailable;
    await Forgot("Author@example.test");
    await Forgot("AUTHOR@example.test");
    Assert.Single(delivery.Messages);
    await Login("Author");
  }

  [Fact]
  public async Task Signup_delivery_failures_do_not_reveal_whether_the_account_exists()
  {
    await Register();
    delivery.Status = HttpStatusCode.ServiceUnavailable;
    var ordinary = await Signup("new-owner@example.test");
    var duplicate = await Signup("AUTHOR@example.test");
    Assert.True(await Read<bool>(ordinary, HttpStatusCode.Accepted));
    Assert.True(await Read<bool>(duplicate, HttpStatusCode.Accepted));
    Assert.True(ordinary.Headers.Contains("Set-Cookie"));
    Assert.True(duplicate.Headers.Contains("Set-Cookie"));
    Assert.Equal(2, delivery.Messages.Count);
    await InDatabase(async db => Assert.Single(await db.Users.ToListAsync(TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Unverified_existing_addresses_never_receive_a_signup_notice_or_verification_link()
  {
    await Register();
    await InDatabase(async db =>
    {
      var user = await db.Users.SingleAsync(TestContext.Current.CancellationToken);
      user.EmailConfirmed = false;
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    Assert.True(await Read<bool>(await Signup("AUTHOR@example.test"), HttpStatusCode.Accepted));
    Assert.Empty(delivery.Messages);
    using var scope = Factory.Services.CreateScope();
    var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
    var account = Assert.IsType<User>(await users.FindByNameAsync("Author"));
    var token = await users.GeneratePasswordResetTokenAsync(account);
    await Status(await Reset(account.Id, token), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      var unchanged = await db.Users.SingleAsync(TestContext.Current.CancellationToken);
      Assert.Equal(account.PasswordHash, unchanged.PasswordHash);
      Assert.False(unchanged.EmailConfirmed);
    });
  }

  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task Duplicate_signup_notifies_only_the_verified_owner_and_keeps_recovery_available(bool hasPassword)
  {
    await Register();
    if (!hasPassword)
    {
      using var scope = Factory.Services.CreateScope();
      var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
      var user = Assert.IsType<User>(await users.FindByNameAsync("Author"));
      Assert.True((await users.RemovePasswordAsync(user)).Succeeded);
      Assert.True((await users.AddLoginAsync(user,
        new UserLoginInfo(IdentityServiceExtensions.GoogleScheme, "google-subject", "Google"))).Succeeded);
    }
    var duplicate = await Signup("AUTHOR@example.test");
    Assert.True(await Read<bool>(duplicate, HttpStatusCode.Accepted));
    Assert.Contains(duplicate.Headers.GetValues("Set-Cookie"), cookie => cookie.Contains("GuitarDB.Registration=", StringComparison.Ordinal));
    var notice = Assert.Single(delivery.Messages);
    Assert.Equal("Author@example.test", notice.To);
    Assert.Equal("GuitarDB signup attempt", notice.Subject);
    Assert.DoesNotContain("#verify=", notice.Text);
    Assert.Contains(hasPassword ? "forgot-password" : "Sign in with Google", notice.Text);
    await Forgot("author@example.test");
    Assert.Equal(2, delivery.Messages.Count);
    await Signup("author@example.test");
    Assert.Equal(2, delivery.Messages.Count);
    clock.Advance(TimeSpan.FromMinutes(30).Subtract(TimeSpan.FromTicks(1)));
    await Signup("Author@example.test");
    Assert.Equal(2, delivery.Messages.Count);
    clock.Advance(TimeSpan.FromTicks(1));
    await Signup("Author@example.test");
    Assert.Equal(3, delivery.Messages.Count);
    var ordinary = await Signup("New-owner@example.test");
    Assert.True(await Read<bool>(ordinary, HttpStatusCode.Accepted));
    Assert.Equal("Verify your email for GuitarDB", delivery.Messages.Last().Subject);
    await InDatabase(async db => Assert.Single(await db.Users.ToListAsync(TestContext.Current.CancellationToken)));
  }

  [Fact]
  public async Task Recipient_recovery_quota_is_atomic_and_reopens_at_thirty_minutes()
  {
    await Register();
    var requests = await Task.WhenAll(Enumerable.Range(0, 4)
      .Select(_ => Anonymous.PostAsJsonAsync("/api/account/forgot-password",
        new { email = "author@example.test" }, TestContext.Current.CancellationToken)));
    foreach (var response in requests) Assert.True(await Read<bool>(response, HttpStatusCode.Accepted));
    Assert.Single(delivery.Messages);
    clock.Advance(TimeSpan.FromMinutes(30).Subtract(TimeSpan.FromTicks(1)));
    await Forgot("Author@example.test");
    Assert.Single(delivery.Messages);
    clock.Advance(TimeSpan.FromTicks(1));
    await Forgot("Author@example.test");
    Assert.Equal(2, delivery.Messages.Count);
  }

  [Theory]
  [InlineData("forgot-password")]
  [InlineData("reset-password")]
  public async Task Both_recovery_endpoints_use_the_signin_request_limits(string action)
  {
    object input = action == "forgot-password" ? new { email = "unknown@example.test" }
      : new { userId = 1, token = "invalid", newPassword = Password, confirmNewPassword = Password };
    var limits = Factory.Services.GetRequiredService<IOptions<ApiRateLimitOptions>>().Value.SignIns;
    for (var i = 0; i < Math.Min(limits.ShortWindow.Value, limits.LongWindow.Value); i++)
      await Status(await Anonymous.PostAsJsonAsync($"/api/account/{action}", input, TestContext.Current.CancellationToken),
        action == "forgot-password" ? HttpStatusCode.Accepted : HttpStatusCode.BadRequest);
    var limited = await Anonymous.PostAsJsonAsync($"/api/account/{action}", input, TestContext.Current.CancellationToken);
    await Status(limited, HttpStatusCode.TooManyRequests);
    Assert.NotNull(limited.Headers.RetryAfter);
    Assert.Empty(delivery.Messages);
  }

  private async Task Forgot(string email)
    => Assert.True(await Read<bool>(await Anonymous.PostAsJsonAsync("/api/account/forgot-password",
      new { email }, TestContext.Current.CancellationToken), HttpStatusCode.Accepted));

  private Task<HttpResponseMessage> Signup(string email)
    => Anonymous.PostAsJsonAsync("/api/account/register",
      new { email, username = "New-member", password = Password, confirmPassword = Password },
      TestContext.Current.CancellationToken);

  private Task<HttpResponseMessage> Reset(int userId, string token, string newPassword = "Replacement-password-42",
    string confirmNewPassword = "Replacement-password-42", HttpClient? client = null)
    => (client ?? Anonymous).PostAsJsonAsync("/api/account/reset-password",
      new { userId, token, newPassword, confirmNewPassword }, TestContext.Current.CancellationToken);

  private static (int Id, string Token) ReadReset(Message message)
  {
    var link = new Uri(message.Text.Split('\n').Single(line => line.StartsWith("https://", StringComparison.Ordinal)));
    Assert.Equal("https://guitardb.example.test/reset-password", link.GetLeftPart(UriPartial.Path));
    Assert.Empty(link.Query);
    var fragment = QueryHelpers.ParseQuery(link.Fragment[1..]);
    return (int.Parse(fragment["userId"]!, System.Globalization.CultureInfo.InvariantCulture), fragment["token"]!);
  }

  private sealed record Message(string To, string Subject, string Text);

  private sealed class CapturedEmail : HttpMessageHandler
  {
    public ConcurrentQueue<Message> Messages { get; } = new();
    public HttpStatusCode Status { get; set; } = HttpStatusCode.OK;

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
    {
      using var json = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
      var message = json.RootElement;
      Messages.Enqueue(new(
        Assert.Single(message.GetProperty("to").EnumerateArray()).GetString()!,
        message.GetProperty("subject").GetString()!,
        message.GetProperty("text").GetString()!));
      return new HttpResponseMessage(Status);
    }
  }

  private sealed class RecoveryClock : TimeProvider
  {
    private DateTimeOffset now = DateTimeOffset.UtcNow;
    public override DateTimeOffset GetUtcNow() => now;
    public void Advance(TimeSpan amount) => now += amount;
  }
}
