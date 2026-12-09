using System.Security.Claims;
using System.Security.Cryptography;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Backend.RateLimiting;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class AccountService(UserManager<User> userManager, ITokenService tokenService, DataContext context,
  RegistrationReservation registration, RegistrationEmail registrationEmail, SignUpOptions signUp,
  AccountEmailQuota accountEmailQuota) : IAccountService
{
  public async Task<ServiceResult<bool>> ForgotPasswordAsync(string email, CancellationToken cancellationToken)
  {
    if (!RegistrationEmail.IsAddress(email))
      return ServiceResult<bool>.Failure(400, "Enter a valid email address.");
    if (!signUp.EmailEnabled)
      return ServiceResult<bool>.Failure(503, "Account email is not configured.");

    var user = await userManager.FindByEmailAsync(email);
    if (user is { EmailConfirmed: true, Email: not null } && accountEmailQuota.TryAcquire(user.Id, recovery: true))
    {
      if (await userManager.HasPasswordAsync(user))
      {
        var token = await userManager.GeneratePasswordResetTokenAsync(user);
        await registrationEmail.SendPasswordResetAsync(user.Email, user.Id, token, cancellationToken);
      }
      else
        await registrationEmail.SendExistingAccountAsync(user.Email, false, false, cancellationToken);
    }
    return ServiceResult<bool>.Success(202, true);
  }

  public async Task<ServiceResult<bool>> ResetPasswordAsync(ResetPasswordDto input)
  {
    const string invalidLink = "This reset link is invalid or expired. Request a new link.";
    if (input.NewPassword != input.ConfirmNewPassword)
      return ServiceResult<bool>.Failure(400, "Passwords must match.");
    var user = await userManager.FindByIdAsync(input.UserId.ToString(System.Globalization.CultureInfo.InvariantCulture));
    if (user is not { EmailConfirmed: true, Email: not null } || !await userManager.HasPasswordAsync(user))
      return ServiceResult<bool>.Failure(400, invalidLink);

    await using var transaction = await context.Database.BeginTransactionAsync();
    var result = await userManager.ResetPasswordAsync(user, input.Token, input.NewPassword);
    if (!result.Succeeded)
      return ServiceResult<bool>.Failure(400, result.Errors.Any(error => error.Code is "InvalidToken" or "ConcurrencyFailure")
        ? invalidLink : string.Join(", ", result.Errors.Select(error => error.Description)));

    user.UpdatedById = user.Id;
    user.UpdatedAt = DateTime.UtcNow;
    if (!(await userManager.UpdateAsync(user)).Succeeded)
      return ServiceResult<bool>.Failure(409, "The account changed while saving. Request a new reset link.");
    await transaction.CommitAsync();
    return ServiceResult<bool>.Success(200, true);
  }

  private async Task NotifyExistingAccountAsync(User user, CancellationToken cancellationToken)
  {
    if (user is { EmailConfirmed: true, Email: not null } && accountEmailQuota.TryAcquire(user.Id))
      await registrationEmail.SendExistingAccountAsync(user.Email, await userManager.HasPasswordAsync(user), true, cancellationToken);
  }

  public async Task<ServiceResult<bool>> RequestRegistrationEmailAsync(string email, string? redirectUrl, CancellationToken cancellationToken)
  {
    if (!RegistrationEmail.IsAddress(email))
      return ServiceResult<bool>.Failure(400, "Enter a valid email address.");
    if (!signUp.EmailEnabled)
      return ServiceResult<bool>.Failure(503, "Email verification is not configured.");

    if (await userManager.FindByEmailAsync(email) is { } existing)
    {
      await NotifyExistingAccountAsync(existing, cancellationToken);
      return ServiceResult<bool>.Success(202, true);
    }

    return await registrationEmail.SendGoogleAsync(email, redirectUrl, cancellationToken)
      ? ServiceResult<bool>.Success(202, true)
      : ServiceResult<bool>.Failure(503, "We could not send a verification email. Try again later.");
  }

  public async Task<ServiceResult<string>> RegisterAsync(RegisterDto input, CancellationToken cancellationToken)
  {
    if (!RegistrationEmail.IsAddress(input.Email))
      return ServiceResult<string>.Failure(400, "Enter a valid email address.");
    if (!input.Username.All(c => char.IsAsciiLetterOrDigit(c) || c == '-'))
      return ServiceResult<string>.Failure(400, "Username can only contain letters, numbers, or hyphens.");
    if (input.Password != input.ConfirmPassword)
      return ServiceResult<string>.Failure(400, "Passwords must match.");
    if (await UserExistsAsync(input.Username))
      return ServiceResult<string>.Failure(400, $"Username '{input.Username}' is not available.");

    var user = new User { UserName = input.Username, Email = input.Email };
    foreach (var validator in userManager.PasswordValidators)
    {
      var validation = await validator.ValidateAsync(userManager, user, input.Password);
      if (!validation.Succeeded) return ServiceResult<string>.Failure(400, validation.Errors.First().Description);
    }
    if (!signUp.EmailEnabled)
      return ServiceResult<string>.Failure(503, "Email verification is not configured.");
    var pending = new PendingRegistration(RandomNumberGenerator.GetHexString(32), input.Email,
      input.Username, userManager.PasswordHasher.HashPassword(user, input.Password));
    var cookie = registrationEmail.ProtectPending(pending);
    if (await userManager.FindByEmailAsync(input.Email) is { } existing)
    {
      await NotifyExistingAccountAsync(existing, cancellationToken);
      return ServiceResult<string>.Success(202, cookie);
    }
    return await registrationEmail.SendSignupAsync(pending, input.RedirectUrl, cancellationToken)
      ? ServiceResult<string>.Success(202, cookie)
      : ServiceResult<string>.Failure(503, "We could not send a verification email. Try again later.");
  }

  public async Task<ServiceResult<UserDto>> VerifyRegistrationAsync(string verification, string? pendingCookie)
  {
    if (pendingCookie is null || registrationEmail.ReadPending(pendingCookie) is not { } pending
      || !string.Equals(pending.Id, verification, StringComparison.Ordinal))
      return ServiceResult<UserDto>.Failure(400,
        "Open the latest link in the browser where you signed up. If the link expired, start again.");

    return await CreateUserAsync(pending.Username, pending.Email, pending.PasswordHash, null);
  }

  public async Task<ServiceResult<GoogleSignInDto>> CompleteGoogleAsync(ClaimsPrincipal google, CompleteGoogleDto input)
  {
    if (google.FindFirstValue("sub") is not { Length: > 0 and <= 255 } subject)
      return ServiceResult<GoogleSignInDto>.Failure(401, "Sign in with Google again.");

    var login = new UserLoginInfo(IdentityServiceExtensions.GoogleScheme, subject, "Google");
    var existing = await userManager.FindByLoginAsync(login.LoginProvider, login.ProviderKey);
    if (input.ExpectedUserId is int expected && expected != existing?.Id)
      return ServiceResult<GoogleSignInDto>.Failure(403, "Sign in with the same account you were editing with.");
    if (existing is not null)
      return ServiceResult<GoogleSignInDto>.Success(200, new(await SessionAsync(existing)));

    if (GoogleEmail(google) is not { } email)
      return ServiceResult<GoogleSignInDto>.Failure(400, "Google did not provide a verified email address.");
    if (await userManager.FindByEmailAsync(email) is not null)
      return ServiceResult<GoogleSignInDto>.Failure(409, "Sign in with the method you originally used for this account.");

    // Google is authoritative for Gmail and Google Workspace addresses, not third-party mailboxes.
    var emailDomain = email[(email.LastIndexOf('@') + 1)..];
    var googleManagesEmail = emailDomain.Equals("gmail.com", StringComparison.OrdinalIgnoreCase)
      || emailDomain.Equals(google.FindFirstValue("hd"), StringComparison.OrdinalIgnoreCase);
    if (!googleManagesEmail && (input.Verification is not { } ticket
      || !string.Equals(userManager.NormalizeEmail(registrationEmail.ReadTicket(ticket)), userManager.NormalizeEmail(email), StringComparison.Ordinal)))
      return ServiceResult<GoogleSignInDto>.Success(200, new(null, email));

    if (input.Username is null)
      return ServiceResult<GoogleSignInDto>.Success(200, new(null));

    var result = await CreateUserAsync(input.Username, email, null, login);
    return result.IsSuccess
      ? ServiceResult<GoogleSignInDto>.Success(201, new(result.Data))
      : ServiceResult<GoogleSignInDto>.Failure(result.StatusCode, result.Message!);
  }

  internal static string? GoogleEmail(ClaimsPrincipal principal)
    => bool.TryParse(principal.FindFirstValue("email_verified"), out var verified) && verified
      && principal.FindFirstValue("email") is { } email && RegistrationEmail.IsAddress(email) ? email : null;

  private async Task<ServiceResult<UserDto>> CreateUserAsync(string username, string email, string? passwordHash, UserLoginInfo? login)
  {
    var usernameUnavailable = $"Username '{username}' is not available";
    const string emailUnavailable = "An account already uses this email. Sign in with the method you originally used.";
    if (await userManager.FindByEmailAsync(email) is not null)
      return ServiceResult<UserDto>.Failure(409, emailUnavailable);
    var user = new User { UserName = username, Email = email, EmailConfirmed = true, PasswordHash = passwordHash };

    if (!registration.IsAcquired)
    {
      foreach (var validator in userManager.UserValidators)
      {
        var validation = await validator.ValidateAsync(userManager, user);
        if (!validation.Succeeded) return ServiceResult<UserDto>.Failure(400, validation.Errors.First().Description);
      }
      registration.RequireAvailable();
    }

    await using var transaction = await context.Database.BeginTransactionAsync();
    IdentityResult result;
    try
    {
      result = await userManager.CreateAsync(user);
    }
    catch (DbUpdateException ex) when (ex.InnerException is PostgresException
    { SqlState: PostgresErrorCodes.UniqueViolation, TableName: "AspNetUsers", ConstraintName: "UserNameIndex" })
    {
      return ServiceResult<UserDto>.Failure(400, usernameUnavailable);
    }
    catch (DbUpdateException ex) when (ex.InnerException is PostgresException
    { SqlState: PostgresErrorCodes.UniqueViolation, TableName: "AspNetUsers", ConstraintName: "EmailIndex" })
    {
      return ServiceResult<UserDto>.Failure(409, emailUnavailable);
    }

    if (!result.Succeeded)
      return ServiceResult<UserDto>.Failure(400, result.Errors.First().Description);
    if (login is not null)
    {
      try
      {
        result = await userManager.AddLoginAsync(user, login);
      }
      catch (DbUpdateException ex) when (ex.InnerException is PostgresException
      { SqlState: PostgresErrorCodes.UniqueViolation, TableName: "AspNetUserLogins" })
      {
        return ServiceResult<UserDto>.Failure(409, "This Google account is already registered. Sign in again.");
      }
      if (!result.Succeeded) return ServiceResult<UserDto>.Failure(409, "This Google account is already registered. Sign in again.");
    }
    result = await userManager.AddToRoleAsync(user, ApplicationRoles.Normal);
    if (!result.Succeeded) return ServiceResult<UserDto>.Failure(400, result.Errors.First().Description);
    await transaction.CommitAsync();
    registration.Commit();

    return ServiceResult<UserDto>.Success(201, await SessionAsync(user));
  }

  private async Task<UserDto> SessionAsync(User user)
    => new()
    {
      Id = user.Id,
      Username = user.UserName!,
      Token = await tokenService.CreateToken(user)
    };

  public async Task<ServiceResult<UserDto>> LoginAsync(LoginDto loginDto)
  {
    if (string.IsNullOrWhiteSpace(loginDto.Username) || string.IsNullOrWhiteSpace(loginDto.Password))
    {
      return ServiceResult<UserDto>.Failure(400, "Username and password must be provided");
    }

    var user = await userManager.Users.FirstOrDefaultAsync(u => u.NormalizedUserName == loginDto.Username.ToUpperInvariant());

    if (user == null || user.UserName == null)
    {
      return ServiceResult<UserDto>.Failure(401, "Invalid username or password");
    }

    var result = await userManager.CheckPasswordAsync(user, loginDto.Password);

    if (!result)
    {
      return ServiceResult<UserDto>.Failure(401, "Invalid username or password");
    }

    if (user.Email is not null && !user.EmailConfirmed)
      return ServiceResult<UserDto>.Failure(403, "Verify your email before signing in.");

    return ServiceResult<UserDto>.Success(200, await SessionAsync(user));
  }

  private async Task<bool> UserExistsAsync(string username)
  {
    return await userManager.Users.AnyAsync(u => u.NormalizedUserName == username.ToUpperInvariant());
  }

  public async Task<ServiceResult<UserDto>> ChangeUsernameAsync(ChangeUsernameDto changeUsernameDto, ClaimsPrincipal userClaims)
  {
    var user = await userManager.GetUserAsync(userClaims);
    if (user == null)
      return ServiceResult<UserDto>.Failure(401, "Unauthorized, user not found");

    if (user.UsernameUpdatedAt.HasValue)
    {
      var oneWeekAgo = DateTime.UtcNow.AddDays(-7);
      if (user.UsernameUpdatedAt.Value > oneWeekAgo)
      {
        var cooldown = user.UsernameUpdatedAt.Value.AddDays(7) - DateTime.UtcNow;
        return ServiceResult<UserDto>.Failure(400, $"Username can only be changed once per week. Cooldown: {cooldown.Days} days, {cooldown.Hours} hours, {cooldown.Minutes} minutes.");
      }
    }

    if (user.UserName == changeUsernameDto.NewUsername)
      return ServiceResult<UserDto>.Failure(400, "New username must be different from the current username.");

    if (!changeUsernameDto.NewUsername.All(c => (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || (c == '-')))
      return ServiceResult<UserDto>.Failure(400, "New username can only contain alphanumeric or hyphen (-) characters");

    var existingUser = await userManager.Users.FirstOrDefaultAsync(u => u.UserName == changeUsernameDto.NewUsername);
    if (existingUser != null && existingUser.Id != user.Id)
      return ServiceResult<UserDto>.Failure(400, $"Username '{changeUsernameDto.NewUsername}' is not available.");

    if (!await userManager.CheckPasswordAsync(user, changeUsernameDto.Password))
      return ServiceResult<UserDto>.Failure(400, "Invalid password.");

    await using var transaction = await context.Database.BeginTransactionAsync();
    var result = await userManager.SetUserNameAsync(user, changeUsernameDto.NewUsername);
    if (!result.Succeeded)
      return ServiceResult<UserDto>.Failure(400, result.Errors.First().Description);

    user.UsernameUpdatedAt = DateTime.UtcNow;
    user.UpdatedById = user.Id;
    user.UpdatedAt = DateTime.UtcNow;
    result = await userManager.UpdateSecurityStampAsync(user);
    if (!result.Succeeded)
      return ServiceResult<UserDto>.Failure(409, "The account changed while saving. Reload before trying again.");

    await transaction.CommitAsync();
    var userDto = new UserDto
    {
      Id = user.Id,
      Username = user.UserName!,
      Token = await tokenService.CreateToken(user)
    };
    return ServiceResult<UserDto>.Success(200, userDto);
  }

  public async Task<ServiceResult<UserDto>> ChangePasswordAsync(ChangePasswordDto changePasswordDto, ClaimsPrincipal userClaims)
  {
    var user = await userManager.GetUserAsync(userClaims);
    if (user == null)
      return ServiceResult<UserDto>.Failure(401, "Unauthorized, user not found");

    if (!await userManager.CheckPasswordAsync(user, changePasswordDto.CurrentPassword))
      return ServiceResult<UserDto>.Failure(400, "Invalid current password.");

    if (changePasswordDto.CurrentPassword == changePasswordDto.NewPassword)
      return ServiceResult<UserDto>.Failure(400, "New password must be different from current password.");

    if (changePasswordDto.ConfirmNewPassword != changePasswordDto.NewPassword)
      return ServiceResult<UserDto>.Failure(400, "Confirm new password must match new password.");

    await using var transaction = await context.Database.BeginTransactionAsync();
    var changePasswordResult = await userManager.ChangePasswordAsync(user, changePasswordDto.CurrentPassword, changePasswordDto.NewPassword);
    if (!changePasswordResult.Succeeded)
    {
      var errors = string.Join(", ", changePasswordResult.Errors.Select(e => e.Description));
      return ServiceResult<UserDto>.Failure(400, $"Failed to change password: {errors}");
    }

    user.UpdatedById = user.Id;
    user.UpdatedAt = DateTime.UtcNow;
    var updateResult = await userManager.UpdateAsync(user);
    if (!updateResult.Succeeded)
      return ServiceResult<UserDto>.Failure(409, "The account changed while saving. Sign in again before trying again.");

    await transaction.CommitAsync();
    var userDto = new UserDto
    {
      Id = user.Id,
      Username = user.UserName!,
      Token = await tokenService.CreateToken(user)
    };
    return ServiceResult<UserDto>.Success(200, userDto);
  }
}
