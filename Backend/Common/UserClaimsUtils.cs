using System.Security.Claims;

namespace Backend.Common;

public class UserClaimsUtils
{
  public static int? GetUserIdOrNull(ClaimsPrincipal userClaims)
  {
    var userIdString = userClaims.FindFirstValue(ClaimTypes.NameIdentifier);
    if (string.IsNullOrEmpty(userIdString))
      return null;

    return int.Parse(userIdString);
  }
}
