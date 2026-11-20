using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class UserVerificationRepository(DataContext context) : IUserVerificationRepository
{
  public Task<PagedList<UserVerificationDto>> GetAsync(int userId, RevisionParams parameters)
  {
    var query = context.UserGuitarVerifications.Where(v => v.UserId == userId)
      .Select(v => new UserVerificationDto { EntityType = "Guitar", EntityId = v.GuitarId, Name = v.Guitar.Name, Extended = false, GrantedAt = v.GrantedAt })
      .Concat(context.UserBrandVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Brand", EntityId = v.BrandId, Name = v.Brand.Name, Extended = v.Extended, GrantedAt = v.GrantedAt }))
      .Concat(context.UserLuthierVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Luthier", EntityId = v.LuthierId, Name = v.Luthier.Name, Extended = v.Extended, GrantedAt = v.GrantedAt }))
      .Concat(context.UserGuitaristVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Guitarist", EntityId = v.GuitaristId, Name = v.Guitarist.Name, Extended = false, GrantedAt = v.GrantedAt }));
    return PagedList<UserVerificationDto>.CreateAsync(query.OrderBy(v => v.EntityType).ThenBy(v => v.EntityId), parameters.Page, parameters.PageSize);
  }

  public async Task<UserVerification?> FindAsync(int userId, string type, int entityId)
    => type switch
    {
      "Guitar" => await context.UserGuitarVerifications.FindAsync(userId, entityId),
      "Brand" => await context.UserBrandVerifications.FindAsync(userId, entityId),
      "Luthier" => await context.UserLuthierVerifications.FindAsync(userId, entityId),
      "Guitarist" => await context.UserGuitaristVerifications.FindAsync(userId, entityId),
      _ => null
    };

  public Task<bool> TargetExistsAsync(string type, int id) => type switch
  {
    "Guitar" => context.Guitars.AnyAsync(g => g.Id == id),
    "Brand" => context.Brands.AnyAsync(g => g.Id == id),
    "Luthier" => context.Luthiers.AnyAsync(g => g.Id == id),
    "Guitarist" => context.Guitarists.AnyAsync(g => g.Id == id),
    _ => Task.FromResult(false)
  };

  public void Add(int userId, UserVerificationInput input, int adminId)
  {
    UserVerification grant = input.EntityType switch
    {
      "Guitar" => new UserGuitarVerification { GuitarId = input.EntityId },
      "Brand" => new UserBrandVerification { BrandId = input.EntityId, Extended = input.Extended },
      "Luthier" => new UserLuthierVerification { LuthierId = input.EntityId, Extended = input.Extended },
      "Guitarist" => new UserGuitaristVerification { GuitaristId = input.EntityId },
      _ => throw new ArgumentException("Unsupported verification entity type.", nameof(input))
    };
    grant.UserId = userId;
    grant.GrantedById = adminId;
    grant.GrantedAt = DateTime.UtcNow;
    context.Add(grant);
  }
  public void Remove(UserVerification grant) => context.Remove(grant);
}
