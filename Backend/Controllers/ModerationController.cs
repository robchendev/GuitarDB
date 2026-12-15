using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Authorize(Policy = "RequireModeratorRole")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class ModerationController(ModerationService moderation) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet("permissions")]
  public async Task<IActionResult> Permissions()
    => Actor.UserId is int id && await moderation.GetPermissionsAsync(id) is { } permissions
      ? Ok(permissions) : Unauthorized();

  [AllowAnonymous]
  [HttpGet("entities/{type}/{id:int}")]
  public async Task<IActionResult> GetLock(string type, int id)
    => await moderation.GetLockAsync(type, id) is { } entity ? Ok(entity) : NotFound();

  [HttpPut("entities/{type}/{id:int}")]
  public async Task<IActionResult> SetLock(string type, int id, EntityLockDto input)
    => (await moderation.SetLockAsync(type, id, input, Actor)).ToActionResult();

  [HttpGet("users")]
  public async Task<IActionResult> Users([FromQuery] UserParams parameters)
    => (await moderation.GetUsersAsync(parameters)).ToPagedActionResult(Response);

  [HttpPut("users/{id:int}")]
  public async Task<IActionResult> SetUser(int id, UserControlsInput input)
    => (await moderation.SetUserAsync(id, input, Actor)).ToActionResult();

  [HttpGet("settings")]
  public async Task<IActionResult> Settings() => Ok(await moderation.GetSettingsAsync());

  [HttpPut("settings")]
  public async Task<IActionResult> SetSettings(ModerationSettingsDto input)
    => (await moderation.SetSettingsAsync(input, Actor)).ToActionResult();

  [HttpPut("reviews/{guitarId:int}/{userId:int}")]
  public async Task<IActionResult> SetReviewVisibility(int guitarId, int userId, ReviewVisibilityDto input)
    => (await moderation.SetReviewVisibilityAsync(guitarId, userId, input, Actor)).ToActionResult();

  [HttpGet("audit")]
  public async Task<IActionResult> Audit([FromQuery] RevisionParams parameters)
    => (await moderation.GetAuditAsync(parameters)).ToPagedActionResult(Response);
}
