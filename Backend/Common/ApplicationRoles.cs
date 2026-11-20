using System.Security.Claims;

namespace Backend.Common;

public static class ApplicationRoles
{
  public const string Normal = "Normal";
  public const string Moderator = "Moderator";
  public const string Admin = "Admin";
  public const string Trusted = "Trusted";
  public const string Verified = "Verified";
  public static IReadOnlyList<string> All { get; } = [Normal, Moderator, Admin, Trusted, Verified];

  public static bool CanModerate(ClaimsPrincipal user) => user.IsInRole(Admin) || user.IsInRole(Moderator);
}
