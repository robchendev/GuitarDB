using System.Security.Claims;
using System.Text;
using Backend.Common;
using Backend.Data;
using Backend.Entities;
using Backend.Services;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authentication.OpenIdConnect;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Extensions;

public static class IdentityServiceExtensions
{
  public const string GoogleScheme = "Google";
  public const string GoogleCookieScheme = "GoogleSignIn";

  public static IServiceCollection AddIdentityServices(
    this IServiceCollection services,
    IConfiguration config
  )
  {
    var signUp = new SignUpOptions(config);
    services.AddSingleton(signUp);
    services.AddDataProtection().SetApplicationName("GuitarDB")
      .PersistKeysToDbContext<DataContext>();
    services.AddHttpClient<RegistrationEmail>(client => client.Timeout = TimeSpan.FromSeconds(10))
      .ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });

    services.AddIdentityCore<User>(opt =>
    {
      opt.Password.RequireNonAlphanumeric = false;
    })
      .AddRoles<Role>()
      .AddRoleManager<RoleManager<Role>>()
      .AddEntityFrameworkStores<DataContext>()
      .AddDefaultTokenProviders();
    services.Configure<DataProtectionTokenProviderOptions>(options =>
      options.TokenLifespan = TimeSpan.FromMinutes(30));

    var authentication = services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
      .AddJwtBearer(options =>
      {
        var tokenKey = config["TokenKey"] ?? throw new InvalidOperationException("TokenKey is required.");
        if (tokenKey.Length < 64)
          throw new InvalidOperationException("TokenKey must contain at least 64 characters.");
        var tokenKeyByteArray = Encoding.UTF8.GetBytes(tokenKey);

        options.TokenValidationParameters = new TokenValidationParameters
        {
          ValidateIssuerSigningKey = true,
          IssuerSigningKey = new SymmetricSecurityKey(tokenKeyByteArray),
          ValidateIssuer = false,
          ValidateAudience = false
        };
        options.Events = new JwtBearerEvents
        {
          OnTokenValidated = async context =>
          {
            var principal = context.Principal;
            var stamp = principal?.FindFirstValue("security_stamp");
            if (principal == null || string.IsNullOrEmpty(stamp))
            {
              context.Fail("The session is no longer valid.");
              return;
            }

            var users = context.HttpContext.RequestServices.GetRequiredService<UserManager<User>>();
            var user = await users.GetUserAsync(principal);
            if (user == null || user.UserName != principal.Identity?.Name
              || stamp != await users.GetSecurityStampAsync(user))
            {
              context.Fail("The session is no longer valid.");
              return;
            }

            var roles = await users.GetRolesAsync(user);
            if (!roles.ToHashSet(StringComparer.Ordinal).SetEquals(
              principal.FindAll(ClaimTypes.Role).Select(claim => claim.Value)))
              context.Fail("The session permissions have changed.");
          }
        };
      });

    if (signUp.GoogleEnabled)
    {
      authentication.AddCookie(GoogleCookieScheme, options =>
      {
        options.Cookie.Name = "__Host-GuitarDB.Google";
        options.Cookie.Path = "/";
        options.Cookie.SecurePolicy = CookieSecurePolicy.Always;
        options.Cookie.SameSite = SameSiteMode.Strict;
        options.ExpireTimeSpan = TimeSpan.FromMinutes(15);
        options.SlidingExpiration = false;
      });
      authentication.AddOpenIdConnect(GoogleScheme, options =>
      {
        options.Authority = "https://accounts.google.com";
        options.ClientId = signUp.GoogleClientId;
        options.ClientSecret = signUp.GoogleClientSecret;
        options.SignInScheme = GoogleCookieScheme;
        options.CallbackPath = "/api/account/google/callback";
        options.ResponseType = "code";
        options.ResponseMode = "query";
        options.UsePkce = true;
        options.MapInboundClaims = false;
        options.Scope.Clear();
        options.Scope.Add("openid");
        options.Scope.Add("email");
        options.Events.OnRedirectToIdentityProvider = context =>
        {
          context.ProtocolMessage.RedirectUri = new Uri(signUp.PublicOrigin!, context.Options.CallbackPath.Value!).AbsoluteUri;
          return Task.CompletedTask;
        };
        options.Events.OnRemoteFailure = context =>
        {
          context.HandleResponse();
          context.Response.Redirect("/signin?google=failed");
          return Task.CompletedTask;
        };
      });
    }

    services.AddAuthorizationBuilder()
      .AddPolicy("RequireAdminRole", policy => policy.RequireRole(ApplicationRoles.Admin))
      .AddPolicy("RequireModeratorRole", policy => policy.RequireRole(ApplicationRoles.Admin, ApplicationRoles.Moderator));

    return services;
  }
}
