using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Backend.Services;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.WebUtilities;

namespace Backend.Controllers;

public class AccountController(IAccountService accountService, SignUpOptions options) : BaseApiController
{
  [HttpPost("registration-email")]
  public async Task<IActionResult> RequestRegistrationEmail(RegistrationEmailDto input, CancellationToken cancellationToken)
  {
    var email = input.Email;
    if (input.Google)
    {
      if (!options.GoogleEnabled || !IsSignUpOrigin()) return Forbid();
      var google = await HttpContext.AuthenticateAsync(IdentityServiceExtensions.GoogleCookieScheme);
      if (google.Principal is null || AccountService.GoogleEmail(google.Principal) is not { } googleEmail)
        return Unauthorized("Sign in with Google again.");
      email = googleEmail;
    }
    return (await accountService.RequestRegistrationEmailAsync(email, input.Google, input.RedirectUrl, cancellationToken)).ToActionResult();
  }

  [HttpGet("google/start")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public async Task<IActionResult> StartGoogle([FromQuery] string? redirectUrl, [FromQuery] int? reauthenticate)
  {
    if (!options.GoogleEnabled) return NotFound();
    await HttpContext.SignOutAsync(IdentityServiceExtensions.GoogleCookieScheme);
    var path = "/signin?google=complete";
    if (redirectUrl is { Length: > 0 and <= 1024 }) path = QueryHelpers.AddQueryString(path, "redirectUrl", redirectUrl);
    if (reauthenticate is > 0) path = QueryHelpers.AddQueryString(path, "reauthenticate", reauthenticate.Value.ToString());
    return Challenge(new AuthenticationProperties { RedirectUri = path }, IdentityServiceExtensions.GoogleScheme);
  }

  [HttpPost("google/complete")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public async Task<IActionResult> CompleteGoogle(CompleteGoogleDto input)
  {
    if (!options.GoogleEnabled) return NotFound();
    if (!IsSignUpOrigin()) return Forbid();
    var google = await HttpContext.AuthenticateAsync(IdentityServiceExtensions.GoogleCookieScheme);
    if (google.Principal is null) return Unauthorized("Sign in with Google again.");
    var result = await accountService.CompleteGoogleAsync(google.Principal, input);
    if (result.Data?.User is not null)
      await HttpContext.SignOutAsync(IdentityServiceExtensions.GoogleCookieScheme);
    return result.ToActionResult();
  }

  private bool IsSignUpOrigin() => Request.Headers.Origin.Count == 1
    && string.Equals(Request.Headers.Origin[0], options.PublicOrigin?.GetLeftPart(UriPartial.Authority), StringComparison.OrdinalIgnoreCase);

  [HttpPost("register")]
  [ProducesResponseType(201)]
  [ProducesResponseType(400)]
  public async Task<IActionResult> Register(RegisterDto registerDto)
    => (await accountService.RegisterAsync(registerDto)).ToActionResult();

  [HttpPost("login")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  public async Task<IActionResult> Login(LoginDto loginDto)
    => (await accountService.LoginAsync(loginDto)).ToActionResult();

  [Authorize]
  [HttpGet("checkAuth")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  public IActionResult CheckAuth() => Ok();

  [Authorize]
  [HttpPost("change-username")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  public async Task<IActionResult> ChangePassword(ChangeUsernameDto changeUsernameDto)
    => (await accountService.ChangeUsernameAsync(changeUsernameDto, User)).ToActionResult();

  [Authorize]
  [HttpPost("change-password")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  public async Task<IActionResult> ChangeUsername(ChangePasswordDto changePasswordDto)
    => (await accountService.ChangePasswordAsync(changePasswordDto, User)).ToActionResult();

}
