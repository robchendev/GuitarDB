using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Entities;

namespace Backend.Interfaces.Repository;

public interface IUserVerificationRepository
{
  Task<PagedList<UserVerificationSummaryDto>> GetUsersAsync(UserParams parameters);
  Task<PagedList<UserVerificationDto>> GetAsync(int userId, RevisionParams parameters);
  Task<UserVerification?> FindAsync(int userId, string type, int entityId);
  Task<bool> TargetExistsAsync(string type, int id);
  void Add(int userId, UserVerificationInput input, int adminId);
  void Remove(UserVerification grant);
}
