using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api/guitars/{guitarId:int}/sound-profiles")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class SoundProfilesController(ISoundProfileService profiles) : ControllerBase
{
  [AllowAnonymous]
  [HttpGet("summary")]
  public async Task<IActionResult> Summary(int guitarId, CancellationToken cancellationToken)
    => (await profiles.GetSummaryAsync(guitarId, cancellationToken)).ToActionResult();

  [AllowAnonymous]
  [HttpGet]
  public async Task<IActionResult> GetAll(int guitarId, [FromQuery] SoundProfileParams parameters, CancellationToken cancellationToken)
    => (await profiles.GetAllAsync(guitarId, parameters, cancellationToken, ApplicationRoles.CanModerate(User))).ToPagedActionResult(Response);

  [Authorize]
  [HttpGet("mine")]
  public async Task<IActionResult> Mine(int guitarId, CancellationToken cancellationToken)
    => (await profiles.GetMineAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), cancellationToken)).ToActionResult();

  [Authorize]
  [HttpPatch("mine/vote")]
  public async Task<IActionResult> SaveVote(int guitarId, SoundProfilePatchInput input, CancellationToken cancellationToken)
    => (await profiles.SaveVoteAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), input, cancellationToken)).ToActionResult();

  [Authorize]
  [HttpDelete("mine/vote")]
  public async Task<IActionResult> RemoveVote(int guitarId, CancellationToken cancellationToken)
    => (await profiles.RemoveVoteAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), cancellationToken)).ToActionResult();

  [Authorize]
  [HttpPut("mine/review")]
  public async Task<IActionResult> SaveReview(int guitarId, GuitarReviewInput input, CancellationToken cancellationToken)
    => (await profiles.SaveReviewAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), input, cancellationToken)).ToActionResult();

  [Authorize]
  [HttpDelete("mine/review")]
  public async Task<IActionResult> RemoveReview(int guitarId, CancellationToken cancellationToken)
    => (await profiles.RemoveReviewAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), cancellationToken)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpDelete("{userId:int}")]
  public async Task<IActionResult> Delete(int guitarId, int userId, CancellationToken cancellationToken)
    => (await profiles.DeleteAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), userId,
      ApplicationRoles.CanModerate(User), cancellationToken)).ToActionResult();
}
