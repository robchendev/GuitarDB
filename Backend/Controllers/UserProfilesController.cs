using Backend.Common.Params;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/users/{username}")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class UserProfilesController(UserProfileService profiles) : ControllerBase
{
  [HttpGet("profile")]
  public async Task<IActionResult> GetProfile(string username, CancellationToken ct)
    => (await profiles.GetProfileAsync(username, ct)).ToActionResult();

  [HttpGet("sound-profile-votes")]
  public async Task<IActionResult> GetVotes(string username, [FromQuery] UserActivityParams parameters, CancellationToken ct)
    => (await profiles.GetVotesAsync(username, parameters, ct)).ToPagedActionResult(Response);

  [HttpGet("forum-posts")]
  public async Task<IActionResult> GetPosts(string username, [FromQuery] UserActivityParams parameters, CancellationToken ct)
    => (await profiles.GetPostsAsync(username, parameters, ct)).ToPagedActionResult(Response);

  [HttpGet("reviews")]
  public async Task<IActionResult> GetReviews(string username, [FromQuery] UserActivityParams parameters, CancellationToken ct)
    => (await profiles.GetReviewsAsync(username, parameters, ct)).ToPagedActionResult(Response);
}
