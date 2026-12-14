using Backend.Common;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize]
[Route("api/account/sound-profile-preference")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class UserSoundProfilePreferenceController(UserProfileService profiles) : ControllerBase
{
  [HttpGet]
  public async Task<IActionResult> Get(CancellationToken ct)
    => UserClaimsUtils.GetUserIdOrNull(User) is int userId
      ? Ok(await profiles.GetOwnPreferenceAsync(userId, ct)) : Unauthorized();

  [HttpPut]
  public async Task<IActionResult> Put(UserSoundProfilePreferenceDto preference, CancellationToken ct)
    => UserClaimsUtils.GetUserIdOrNull(User) is int userId
      ? (await profiles.SavePreferenceAsync(userId, preference, ct)).ToActionResult() : Unauthorized();

  [HttpDelete]
  public async Task<IActionResult> Delete(CancellationToken ct)
  {
    if (UserClaimsUtils.GetUserIdOrNull(User) is not int userId) return Unauthorized();
    await profiles.DeletePreferenceAsync(userId, ct);
    return NoContent();
  }
}
