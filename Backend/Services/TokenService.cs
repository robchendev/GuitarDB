using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Backend.Entities;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;

namespace Backend.Services;

public class TokenService(IConfiguration config, UserManager<User> userManager) : ITokenService
{
  public async Task<string> CreateToken(User user)
  {
    var tokenKey = config["TokenKey"] ?? throw new InvalidOperationException("TokenKey is required.");
    if (tokenKey.Length < 64) throw new InvalidOperationException("TokenKey must contain at least 64 characters.");

    var tokenKeyByteArray = Encoding.UTF8.GetBytes(tokenKey);
    var key = new SymmetricSecurityKey(tokenKeyByteArray);

    if (user.UserName == null)
    {
      throw new InvalidOperationException("Cannot issue a token without a username.");
    }

    var claims = new List<Claim>
    {
      new(ClaimTypes.NameIdentifier, user.Id.ToString()),
      new(ClaimTypes.Name, user.UserName),
      new("security_stamp", await userManager.GetSecurityStampAsync(user))
    };

    var roles = await userManager.GetRolesAsync(user);
    claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

    var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha512Signature);

    var tokenDescriptor = new SecurityTokenDescriptor
    {
      Subject = new ClaimsIdentity(claims),
      Expires = DateTime.UtcNow.AddDays(7),
      SigningCredentials = credentials
    };

    var tokenHandler = new JwtSecurityTokenHandler();
    var token = tokenHandler.CreateToken(tokenDescriptor);

    return tokenHandler.WriteToken(token);
  }
}
