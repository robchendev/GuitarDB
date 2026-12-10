using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class AdminController(IAdminService adminService) : BaseApiController
{
  [Authorize(Policy = "RequireAdminRole")]
  [HttpGet("users-with-roles")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  public async Task<IActionResult> GetUsersWithRoles([FromQuery] AdminUserParams userParams)
    => Ok(await adminService.GetUsersWithRolesAsync(userParams, Response));

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPost("edit-roles/{username}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(409)]
  public async Task<IActionResult> EditRoles(string username, [FromQuery] string roles, EditRolesInput input)
    => (await adminService.EditRolesAsync(username, roles, input, User)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  [HttpGet("verification-requests")]
  public async Task<IActionResult> GetVerificationRequests([FromQuery] RevisionParams parameters)
    => (await adminService.GetVerificationRequestsAsync(parameters)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPost("verification-requests/{requestId:int}")]
  public async Task<IActionResult> ReviewVerification(int requestId, ReviewVerificationInput input)
    => (await adminService.ReviewVerificationAsync(requestId, input, User)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpGet("verifications")]
  public async Task<IActionResult> GetVerificationUsers([FromQuery] UserParams parameters)
    => (await adminService.GetVerificationUsersAsync(parameters)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireAdminRole")]
  [HttpGet("users/{userId:int}/verifications")]
  public async Task<IActionResult> GetVerifications(int userId, [FromQuery] RevisionParams parameters)
    => (await adminService.GetVerificationsAsync(userId, parameters)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPut("users/{userId:int}/verifications")]
  public async Task<IActionResult> SetVerification(int userId, UserVerificationInput input)
    => (await adminService.SetVerificationAsync(userId, input, User)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("users/{userId:int}/verifications")]
  public async Task<IActionResult> RemoveVerification(int userId, UserVerificationInput input)
    => (await adminService.RemoveVerificationAsync(userId, input, User)).ToActionResult();
}
