using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;

namespace Backend.Interfaces.Repository;

public interface IUserVerificationRepository
{
  Task<PagedList<UserVerificationSummaryDto>> GetUsersAsync(UserParams parameters);
  Task<PagedList<UserVerificationDto>> GetAsync(int userId, RevisionParams parameters);
  Task<PagedList<UserVerificationDto>> GetPublicAsync(int userId, RevisionParams parameters);
  Task<PagedList<VerificationRequestDto>> GetRequestsAsync(RevisionParams parameters);
  Task<string?> TargetNameAsync(string type, int id);
  Task<UserVerification?> FindAsync(int userId, string type, int entityId);
  Task<bool> TargetExistsAsync(string type, int id);
  void Add(int userId, UserVerificationInput input, int adminId);
  void Remove(UserVerification grant);
}
