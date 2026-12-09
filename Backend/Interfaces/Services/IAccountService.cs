using System.Security.Claims;
using Backend.Common;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IAccountService
{
  Task<ServiceResult<bool>> ForgotPasswordAsync(string email, CancellationToken cancellationToken);

  Task<ServiceResult<bool>> ResetPasswordAsync(ResetPasswordDto input);

  Task<ServiceResult<bool>> RequestRegistrationEmailAsync(string email, string? redirectUrl, CancellationToken cancellationToken);

  Task<ServiceResult<GoogleSignInDto>> CompleteGoogleAsync(ClaimsPrincipal google, CompleteGoogleDto input);

  Task<ServiceResult<string>> RegisterAsync(RegisterDto input, CancellationToken cancellationToken);

  Task<ServiceResult<UserDto>> VerifyRegistrationAsync(string verification, string? pendingCookie);

  /// <summary>
  /// Logs in an existing user.
  /// </summary>
  /// <param name="loginDto">The login credentials.</param>
  /// <returns><see cref="UserDto"/> Logged in user information and token.</returns>
  Task<ServiceResult<UserDto>> LoginAsync(LoginDto loginDto);

  /// <summary>
  /// Changes the logged in user's username.
  /// </summary>
  /// <param name="changeUsernameDto">Credentials with new username.</param>
  /// <param name="userClaims">Claims of the authenticated user.</param>
  /// <returns><see cref="UserDto"/> Updated user information and token.</returns>
  Task<ServiceResult<UserDto>> ChangeUsernameAsync(ChangeUsernameDto changeUsernameDto, ClaimsPrincipal userClaims);

  /// <summary>
  /// Changes the logged in user's password.
  /// </summary>
  /// <param name="changePasswordDto">Credentials with new password.</param>
  /// <param name="userClaims">Claims of the authenticated user.</param>
  /// <returns><see cref="UserDto"/> Updated user information and token.</returns>
  Task<ServiceResult<UserDto>> ChangePasswordAsync(ChangePasswordDto changePasswordDto, ClaimsPrincipal userClaims);
}
