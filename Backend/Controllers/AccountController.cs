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
  [HttpPost("forgot-password")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public async Task<IActionResult> ForgotPassword(ForgotPasswordDto input, CancellationToken cancellationToken)
    => (await accountService.ForgotPasswordAsync(input.Email, cancellationToken)).ToActionResult();

  [HttpPost("reset-password")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public async Task<IActionResult> ResetPassword(ResetPasswordDto input)
    => (await accountService.ResetPasswordAsync(input)).ToActionResult();

  [HttpPost("registration-email")]
  public async Task<IActionResult> RequestRegistrationEmail(RegistrationEmailDto input, CancellationToken cancellationToken)
  {
    if (!input.Google || !options.GoogleEnabled || !IsSignUpOrigin()) return Forbid();
    var google = await HttpContext.AuthenticateAsync(IdentityServiceExtensions.GoogleCookieScheme);
    if (google.Principal is null || AccountService.GoogleEmail(google.Principal) is not { } email)
      return Unauthorized("Sign in with Google again.");
    return (await accountService.RequestRegistrationEmailAsync(email, input.RedirectUrl, cancellationToken)).ToActionResult();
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
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  [ProducesResponseType(202)]
  [ProducesResponseType(400)]
  public async Task<IActionResult> Register(RegisterDto input, CancellationToken cancellationToken)
  {
    var result = await accountService.RegisterAsync(input, cancellationToken);
    if (!result.IsSuccess) return result.ToActionResult();
    if (result.Data is { } cookie)
    {
      var cookieOptions = PendingCookieOptions();
      cookieOptions.MaxAge = RegistrationEmail.Lifetime;
      Response.Cookies.Append(PendingCookieName, cookie, cookieOptions);
    }
    return Accepted(true);
  }

  [HttpPost("register/verify")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  [ProducesResponseType(201)]
  [ProducesResponseType(400)]
  public async Task<IActionResult> VerifyRegistration(VerifyRegistrationDto input)
  {
    var result = await accountService.VerifyRegistrationAsync(input.Verification, Request.Cookies[PendingCookieName]);
    if (result.IsSuccess) Response.Cookies.Delete(PendingCookieName, PendingCookieOptions());
    return result.ToActionResult();
  }

  private bool UseSecureRegistrationCookie => options.PublicOrigin?.Scheme != Uri.UriSchemeHttp;
  private string PendingCookieName => UseSecureRegistrationCookie
    ? "__Host-GuitarDB.Registration" : "GuitarDB.Registration";

  private CookieOptions PendingCookieOptions() => new()
  {
    Path = "/",
    HttpOnly = true,
    Secure = UseSecureRegistrationCookie,
    SameSite = SameSiteMode.Strict,
  };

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
