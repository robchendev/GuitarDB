using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Backend.Tests.Integration;

public sealed class ApiFactory(string connection, Action<IServiceCollection>? configure = null)
  : WebApplicationFactory<Guitar>
{
  public const string SigningKey = "GuitarDB integration tests use only this non-production signing key with sufficient length.";
  public TestLog Logs { get; } = new();

  protected override void ConfigureWebHost(IWebHostBuilder builder)
  {
    builder.UseEnvironment("Production");
    builder.ConfigureAppConfiguration((_, configuration) =>
    {
      configuration.Sources.Clear();
      configuration.AddJsonFile("appsettings.RateLimiting.json", optional: false, reloadOnChange: false);
      configuration.AddInMemoryCollection(new Dictionary<string, string?>
      {
        ["ConnectionStrings:DefaultConnection"] = connection,
        ["TokenKey"] = SigningKey,
        ["InitializeDatabase"] = "false",
        ["SeedDevelopmentData"] = "false"
      });
    });
    builder.ConfigureLogging(logging => logging.ClearProviders().AddProvider(Logs));
    builder.ConfigureServices(services => configure?.Invoke(services));
  }
}

public sealed class TestLog : ILoggerProvider
{
  public System.Collections.Concurrent.ConcurrentQueue<Exception> Exceptions { get; } = new();
  public ILogger CreateLogger(string categoryName) => new CaptureLogger(Exceptions);
  public void Dispose() { }

  private sealed class CaptureLogger(System.Collections.Concurrent.ConcurrentQueue<Exception> exceptions) : ILogger
  {
    public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
    public bool IsEnabled(LogLevel logLevel) => logLevel >= LogLevel.Warning;
    public void Log<TState>(LogLevel logLevel, EventId eventId, TState state, Exception? exception,
      Func<TState, Exception?, string> formatter)
    {
      if (exception != null) exceptions.Enqueue(exception);
    }
  }
}

public abstract class ApiTest : IAsyncLifetime
{
  protected const string Password = "Test-password-42";
  protected TestDatabase Database { get; } = new();
  private ApiFactory? factory;
  private HttpClient? anonymous;
  protected ApiFactory Factory => factory ?? throw new InvalidOperationException("The test API host has not been initialized.");
  protected HttpClient Anonymous => anonymous ?? throw new InvalidOperationException("The test API client has not been initialized.");
  protected virtual void ConfigureServices(IServiceCollection services) { }

  public async ValueTask InitializeAsync()
  {
    await Database.CreateAsync();
    factory = new ApiFactory(Database.ConnectionString, ConfigureServices);
    anonymous = factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false });
  }

  public async ValueTask DisposeAsync()
  {
    try
    {
      anonymous?.Dispose();
      if (factory != null) await factory.DisposeAsync();
    }
    finally
    {
      await Database.DisposeAsync();
    }
  }

  protected async Task<UserDto> Register(string username = "Author")
    => await Read<UserDto>(await VerifyPendingRegistration(username, $"{username}@example.test"), HttpStatusCode.Created);

  protected async Task<HttpResponseMessage> VerifyPendingRegistration(string username, string email)
  {
    using var scope = Factory.Services.CreateScope();
    var user = new User { UserName = username, Email = email };
    var hash = scope.ServiceProvider.GetRequiredService<UserManager<User>>().PasswordHasher.HashPassword(user, Password);
    var pending = new PendingRegistration(RandomNumberGenerator.GetHexString(32), email, username, hash);
    var cookie = scope.ServiceProvider.GetRequiredService<RegistrationEmail>().ProtectPending(pending);
    using var request = new HttpRequestMessage(HttpMethod.Post, "/api/account/register/verify")
    {
      Content = JsonContent.Create(new { verification = pending.Id })
    };
    request.Headers.Add("Cookie", $"__Host-GuitarDB.Registration={cookie}");
    return await Anonymous.SendAsync(request, TestContext.Current.CancellationToken);
  }

  protected async Task<HttpClient> Member(string username = "Author", params string[] roles)
  {
    var user = await Register(username);
    if (roles.Length > 0)
    {
      using var scope = Factory.Services.CreateScope();
      var users = scope.ServiceProvider.GetRequiredService<UserManager<User>>();
      var entity = await users.FindByNameAsync(username);
      Assert.NotNull(entity);
      Assert.True((await users.AddToRolesAsync(entity, roles)).Succeeded);
      user = await Login(username);
    }
    return Client(user.Token);
  }

  protected HttpClient Client(string token)
  {
    var client = Factory.CreateClient();
    client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
    return client;
  }

  protected async Task<UserDto> Login(string username, string password = Password)
    => await Read<UserDto>(await Anonymous.PostAsJsonAsync("/api/account/login", new { username, password }, cancellationToken: TestContext.Current.CancellationToken));

  protected static async Task<UserWithRolesDto> RoleUser(HttpClient admin, string username)
  {
    var users = await Read<UserWithRolesDto[]>(await admin.GetAsync(
      $"/api/admin/users-with-roles?username={Uri.EscapeDataString(username)}", TestContext.Current.CancellationToken));
    return Assert.Single(users, user => string.Equals(user.Username, username, StringComparison.OrdinalIgnoreCase));
  }

  protected static Task<HttpResponseMessage> EditRoles(HttpClient actor, UserWithRolesDto user, params string[] roles)
    => actor.PutAsJsonAsync(
      $"/api/admin/users/{Uri.EscapeDataString(user.Username!)}/roles",
      new { userId = user.Id, user.ConcurrencyStamp, roles }, TestContext.Current.CancellationToken);

  protected static async Task<T> Read<T>(HttpResponseMessage response, HttpStatusCode status = HttpStatusCode.OK)
  {
    var text = await response.Content.ReadAsStringAsync(cancellationToken: TestContext.Current.CancellationToken);
    Assert.True(response.StatusCode == status, $"Expected {(int)status}, got {(int)response.StatusCode}: {text}");
    return JsonSerializer.Deserialize<T>(text, new JsonSerializerOptions(JsonSerializerDefaults.Web))
      ?? throw new Xunit.Sdk.XunitException($"Missing {typeof(T).Name} response: {text}");
  }

  protected static async Task Status(HttpResponseMessage response, HttpStatusCode status)
    => Assert.True(response.StatusCode == status,
      $"Expected {(int)status}, got {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync(cancellationToken: TestContext.Current.CancellationToken)}");

  protected async Task InDatabase(Func<DataContext, Task> action)
  {
    await using var context = Database.CreateContext();
    await action(context);
  }

  protected static object Content(string name = "Test model", string? description = "Original description",
    string? countryId = null, int? luthierId = null, uint? rowVersion = null, string comment = "Explain this change", int? brandId = null)
    => new { guitarType = GuitarType.Acoustic, name, description, countryId, brandId, luthierId, rowVersion, comment };

  protected static async Task<JsonElement> Submit(HttpClient author, string type, object? content = null, int? entityId = null)
    => await Read<JsonElement>(await author.PostAsJsonAsync(
      entityId == null ? $"/api/{type}" : $"/api/{type}/{entityId}/revisions", content ?? Content(), cancellationToken: TestContext.Current.CancellationToken));

  protected static async Task<JsonElement> ReadEntity(HttpClient client, string type, JsonElement snapshot, int? entityId = null)
  {
    Assert.Equal("Committed", snapshot.GetProperty("status").GetString());
    var key = type switch { "guitars" => "guitarId", "brands" => "brandId", "luthiers" => "luthierId", "guitarists" => "guitaristId", _ => throw new ArgumentOutOfRangeException(nameof(type)) };
    var id = snapshot.GetProperty(key).GetInt32();
    if (entityId != null) Assert.Equal(entityId, id);
    return await Read<JsonElement>(await client.GetAsync($"/api/{type}/{id}", TestContext.Current.CancellationToken));
  }
}
