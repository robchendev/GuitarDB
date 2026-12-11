using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Authorize]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class VerificationsController(IVerificationService verifications) : BaseApiController
{
  [HttpPost("requests")]
  public async Task<IActionResult> Submit(VerificationRequestInput input)
    => (await verifications.SubmitAsync(input, User)).ToActionResult();

  [HttpGet("visibility")]
  public async Task<IActionResult> GetVisibility()
    => (await verifications.GetVisibilityAsync(User)).ToActionResult();

  [HttpPut("visibility")]
  public async Task<IActionResult> SetVisibility(VerificationVisibilityDto input)
    => (await verifications.SetVisibilityAsync(input, User)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("users/{userId:int}")]
  public async Task<IActionResult> GetPublic(int userId, [FromQuery] RevisionParams parameters)
    => (await verifications.GetPublicAsync(userId, parameters)).ToPagedActionResult(Response);
}
