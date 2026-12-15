using Backend.Common;
using Backend.Common.Params;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api/guitars/{guitarId:int}/reviews")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class GuitarReviewsController(ISoundProfileService profiles) : ControllerBase
{
  [AllowAnonymous]
  [HttpGet]
  public async Task<IActionResult> GetAll(int guitarId, [FromQuery] SoundProfileParams parameters, CancellationToken cancellationToken)
    => (await profiles.GetReviewExcerptsAsync(guitarId, parameters, ApplicationRoles.CanModerate(User), cancellationToken))
      .ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{userId:int}")]
  public async Task<IActionResult> GetByAuthor(int guitarId, int userId, CancellationToken cancellationToken)
    => (await profiles.GetReviewAsync(guitarId, userId, UserClaimsUtils.GetUserIdOrNull(User),
      ApplicationRoles.CanModerate(User), cancellationToken)).ToActionResult();

  [Authorize]
  [HttpGet("mine")]
  public async Task<IActionResult> Mine(int guitarId, CancellationToken cancellationToken)
    => (await profiles.GetMyReviewAsync(guitarId, UserClaimsUtils.GetUserIdOrNull(User), cancellationToken)).ToActionResult();
}
