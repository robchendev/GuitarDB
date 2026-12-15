using System.ComponentModel.DataAnnotations;
using Backend.Common;
using Backend.DTOs;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize]
[Route("api/notifications")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class DiscussionNotificationsController(DiscussionNotificationService notifications) : ControllerBase
{
  [HttpGet]
  public async Task<IActionResult> Inbox([Range(1, int.MaxValue)] int? before, bool unreadOnly, CancellationToken ct)
    => UserClaimsUtils.GetUserIdOrNull(User) is int userId
      ? Ok(await notifications.GetAsync(userId, unreadOnly, before, ct))
      : Unauthorized();

  [HttpGet("unread")]
  public async Task<IActionResult> Unread(CancellationToken ct)
    => UserClaimsUtils.GetUserIdOrNull(User) is int userId
      ? Ok(await notifications.HasUnreadAsync(userId, ct))
      : Unauthorized();

  [HttpPatch("{id:int:min(1)}")]
  public async Task<IActionResult> Read(int id, DiscussionNotificationReadUpdate input, CancellationToken ct)
  {
    if (UserClaimsUtils.GetUserIdOrNull(User) is not int userId) return Unauthorized();
    await notifications.MarkReadAsync(userId, id, ct);
    return NoContent();
  }

  [HttpPatch]
  public async Task<IActionResult> ReadAll(DiscussionNotificationReadUpdate input, CancellationToken ct)
  {
    if (UserClaimsUtils.GetUserIdOrNull(User) is not int userId) return Unauthorized();
    await notifications.MarkReadAsync(userId, null, ct);
    return NoContent();
  }

  [HttpGet("settings")]
  public async Task<IActionResult> Settings(CancellationToken ct)
  {
    if (UserClaimsUtils.GetUserIdOrNull(User) is not int userId) return Unauthorized();
    var settings = await notifications.GetSettingsAsync(userId, ct);
    return settings == null ? NotFound() : Ok(settings);
  }

  [HttpPut("settings")]
  public async Task<IActionResult> SetSettings(DiscussionNotificationSettings input, CancellationToken ct)
  {
    if (UserClaimsUtils.GetUserIdOrNull(User) is not int userId) return Unauthorized();
    return await notifications.SetSettingsAsync(userId, input, ct) ? NoContent() : NotFound();
  }
}
