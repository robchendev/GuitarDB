using System.Security.Claims;
using System.Text;
using Backend.Common;
using Backend.Data;
using Backend.Entities;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Extensions;

public static class IdentityServiceExtensions
{
  public static IServiceCollection AddIdentityServices(
    this IServiceCollection services,
    IConfiguration config
  )
  {
    services.AddIdentityCore<User>(opt =>
    {
      opt.Password.RequireNonAlphanumeric = false;
    })
      .AddRoles<Role>()
      .AddRoleManager<RoleManager<Role>>()
      .AddEntityFrameworkStores<DataContext>();

    services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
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

    services.AddAuthorizationBuilder()
      .AddPolicy("RequireAdminRole", policy => policy.RequireRole(ApplicationRoles.Admin))
      .AddPolicy("RequireModeratorRole", policy => policy.RequireRole(ApplicationRoles.Admin, ApplicationRoles.Moderator));

    return services;
  }
}
