using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Authorize]
[Route("api/guitarist-links")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class GuitaristLinksController(GuitaristLinkService links) : BaseApiController
{
  [HttpGet("mine")]
  public async Task<IActionResult> Mine() => Ok(new { link = await links.GetMineAsync(Actor.UserId!.Value) });

  [HttpPut("visibility")]
  public async Task<IActionResult> Visibility(GuitaristLinkVisibilityInput input)
    => (await links.SetVisibilityAsync(Actor.UserId!.Value, input.ShowUsername)).ToActionResult();

  [HttpPost("requests")]
  public async Task<IActionResult> RequestLink(GuitaristLinkRequestInput input)
    => (await links.RequestAsync(Actor.UserId!.Value, input)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpGet("users")]
  public async Task<IActionResult> Users([FromQuery] UserParams parameters)
    => (await links.GetUsersAsync(parameters)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireAdminRole")]
  [HttpGet("requests")]
  public async Task<IActionResult> Requests([FromQuery] RevisionParams parameters)
    => (await links.GetRequestsAsync(parameters)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPost("requests/{id:int}/review")]
  public async Task<IActionResult> Review(int id, GuitaristLinkReviewInput input)
    => (await links.ReviewRequestAsync(id, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPut("users/{id:int}")]
  public async Task<IActionResult> SetLink(int id, SetGuitaristLinkInput input)
    => (await links.SetLinkAsync(id, input.GuitaristId, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("users/{id:int}/{guitaristId:int}")]
  public async Task<IActionResult> RemoveLink(int id, int guitaristId)
    => (await links.RemoveLinkAsync(id, guitaristId, Actor)).ToActionResult();
}
