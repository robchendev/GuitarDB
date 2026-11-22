using System.Security.Claims;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Services;
using Backend.RateLimiting;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Services;

public class AccountService(UserManager<User> userManager, ITokenService tokenService, DataContext context,
  RegistrationReservation registration) : IAccountService
{
  public async Task<ServiceResult<UserDto>> RegisterAsync(RegisterDto registerDto)
  {
    if (string.IsNullOrWhiteSpace(registerDto.Username) || string.IsNullOrWhiteSpace(registerDto.Password))
    {
      return ServiceResult<UserDto>.Failure(400, "Username and password must be provided");
    }
    if (!registerDto.Username.All(c => (c >= 'A' && c <= 'Z') || (c >= 'a' && c <= 'z') || (c >= '0' && c <= '9') || (c == '-')))
    {
      return ServiceResult<UserDto>.Failure(400, "Username can only contain alphanumeric or hyphen (-) characters");
    }
    var usernameUnavailable = $"Username '{registerDto.Username}' is not available";
    if (await UserExistsAsync(registerDto.Username))
    {
      return ServiceResult<UserDto>.Failure(400, usernameUnavailable);
    }
    if (registerDto.Password != registerDto.ConfirmPassword)
    {
      return ServiceResult<UserDto>.Failure(400, "Password and Confirm Password must match");
    }

    var user = new User
    {
      UserName = registerDto.Username,
    };

    if (!registration.IsAcquired)
    {
      foreach (var validator in userManager.UserValidators)
      {
        var validation = await validator.ValidateAsync(userManager, user);
        if (!validation.Succeeded) return ServiceResult<UserDto>.Failure(400, validation.Errors.First().Description);
      }
      foreach (var validator in userManager.PasswordValidators)
      {
        var validation = await validator.ValidateAsync(userManager, user, registerDto.Password);
        if (!validation.Succeeded) return ServiceResult<UserDto>.Failure(400, validation.Errors.First().Description);
      }
      registration.RequireAvailable();
    }

    await using var transaction = await context.Database.BeginTransactionAsync();
    IdentityResult result;
    try
    {
      result = await userManager.CreateAsync(user, registerDto.Password);
    }
    catch (DbUpdateException ex) when (ex.InnerException is PostgresException
    { SqlState: PostgresErrorCodes.UniqueViolation, TableName: "AspNetUsers", ConstraintName: "UserNameIndex" })
    {
      return ServiceResult<UserDto>.Failure(400, usernameUnavailable);
    }

    if (!result.Succeeded)
    {
      return ServiceResult<UserDto>.Failure(400, result.Errors.First().Description);
    }
    result = await userManager.AddToRoleAsync(user, ApplicationRoles.Normal);
    if (!result.Succeeded) return ServiceResult<UserDto>.Failure(400, result.Errors.First().Description);
    await transaction.CommitAsync();
    registration.Commit();

    var userDto = new UserDto
    {
      Id = user.Id,
      Username = user.UserName,
      Token = await tokenService.CreateToken(user)
    };
    return ServiceResult<UserDto>.Success(201, userDto);
  }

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

    var userDto = new UserDto
    {
      Id = user.Id,
      Username = user.UserName,
      Token = await tokenService.CreateToken(user)
    };
    return ServiceResult<UserDto>.Success(200, userDto);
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
