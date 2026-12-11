using System.Security.Claims;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;

namespace Backend.Interfaces.Services;

public interface IVerificationService
{
  Task<ServiceResult<int>> SubmitAsync(VerificationRequestInput input, ClaimsPrincipal actor);
  Task<ServiceResult<VerificationVisibilityDto>> GetVisibilityAsync(ClaimsPrincipal actor);
  Task<ServiceResult<VerificationVisibilityDto>> SetVisibilityAsync(VerificationVisibilityDto input, ClaimsPrincipal actor);
  Task<PagedList<UserVerificationDto>> GetPublicAsync(int userId, RevisionParams parameters);
}
