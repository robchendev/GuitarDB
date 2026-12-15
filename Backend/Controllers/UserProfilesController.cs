using Backend.Common.Params;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/users")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class UserProfilesController(UserProfileService profiles) : ControllerBase
{
  [HttpGet("{username}/profile")]
  public async Task<IActionResult> GetProfile(string username, CancellationToken ct)
    => (await profiles.GetProfileAsync(username, ct)).ToActionResult();

  [HttpGet("{username}/sound-profile-votes")]
  public async Task<IActionResult> GetVotes(string username, [FromQuery] UserActivityParams parameters, CancellationToken ct)
    => (await profiles.GetVotesAsync(username, parameters, ct)).ToPagedActionResult(Response);

  [HttpGet("{username}/forum-posts")]
  public async Task<IActionResult> GetPosts(string username, [FromQuery] UserActivityParams parameters, CancellationToken ct)
    => (await profiles.GetPostsAsync(username, parameters, ct)).ToPagedActionResult(Response);

  [HttpGet("{username}/reviews")]
  public async Task<IActionResult> GetReviews(string username, [FromQuery] UserActivityParams parameters, CancellationToken ct)
    => (await profiles.GetReviewsAsync(username, parameters, ct)).ToPagedActionResult(Response);
}
