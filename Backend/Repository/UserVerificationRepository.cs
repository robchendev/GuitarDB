using Backend.Common;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Repository;

public class UserVerificationRepository(DataContext context) : IUserVerificationRepository
{
  public Task<PagedList<UserVerificationSummaryDto>> GetUsersAsync(UserParams parameters)
  {
    var counts = context.UserGuitarVerifications.Select(v => new { v.UserId, Extended = false })
      .Concat(context.UserGuitaristVerifications.Select(v => new { v.UserId, Extended = false }))
      .Concat(context.UserBrandVerifications.Select(v => new { v.UserId, v.Extended }))
      .Concat(context.UserLuthierVerifications.Select(v => new { v.UserId, v.Extended }))
      .GroupBy(v => v.UserId)
      .Select(group => new
      {
        UserId = group.Key,
        Direct = group.Count(v => !v.Extended),
        Extended = group.Count(v => v.Extended)
      });
    var users = context.Users.AsQueryable();
    if (!string.IsNullOrWhiteSpace(parameters.Username))
    {
      var username = parameters.Username.Trim().ToUpperInvariant();
      users = users.Where(user => user.NormalizedUserName != null && user.NormalizedUserName.Contains(username));
    }
    var query = from user in users
                join count in counts on user.Id equals count.UserId
                select new UserVerificationSummaryDto
                {
                  Id = user.Id,
                  Username = user.UserName,
                  DirectVerifications = count.Direct,
                  ExtendedVerifications = count.Extended
                };
    return PagedList<UserVerificationSummaryDto>.CreateAsync(
      query.OrderByDescending(user => user.Id), parameters.Page, parameters.PageSize);
  }

  public Task<PagedList<UserVerificationDto>> GetAsync(int userId, RevisionParams parameters)
    => PagedList<UserVerificationDto>.CreateAsync(
      FullGrantQuery(userId).OrderBy(v => v.EntityType).ThenBy(v => v.EntityId),
      parameters.Page, parameters.PageSize);

  public async Task<PagedList<UserVerificationDto>> GetPublicAsync(int userId, RevisionParams parameters)
  {
    var visibility = await context.Users.AsNoTracking().Where(u => u.Id == userId)
      .Select(u => new
      {
        u.ShowGuitarVerifications,
        u.ShowBrandVerifications,
        u.ShowLuthierVerifications,
        u.ShowGuitaristVerifications
      })
      .SingleOrDefaultAsync();
    if (visibility == null || (!visibility.ShowGuitarVerifications && !visibility.ShowBrandVerifications
      && !visibility.ShowLuthierVerifications && !visibility.ShowGuitaristVerifications))
      return new PagedList<UserVerificationDto>([], 0, parameters.Page, parameters.PageSize);

    IQueryable<UserVerificationDto>? query = null;
    if (visibility.ShowGuitarVerifications)
    {
      query = context.UserGuitarVerifications.Where(v => v.UserId == userId)
      .Select(v => new UserVerificationDto { EntityType = "Guitar", EntityId = v.GuitarId, Name = v.Guitar.Name, Extended = false, LinkedAccount = false, OrdinaryGrant = true, GrantedAt = v.GrantedAt })
        .AsNoTracking();
    }
    if (visibility.ShowBrandVerifications)
    {
      query = Concatenate(query, context.UserBrandVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Brand", EntityId = v.BrandId, Name = v.Brand.Name, Extended = v.Extended, LinkedAccount = false, OrdinaryGrant = true, GrantedAt = v.GrantedAt })
        .AsNoTracking());
    }
    if (visibility.ShowLuthierVerifications)
    {
      query = Concatenate(query, context.UserLuthierVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Luthier", EntityId = v.LuthierId, Name = v.Luthier.Name, Extended = v.Extended, LinkedAccount = false, OrdinaryGrant = true, GrantedAt = v.GrantedAt })
        .AsNoTracking());
    }
    if (visibility.ShowGuitaristVerifications)
    {
      query = Concatenate(query, context.UserGuitaristVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Guitarist", EntityId = v.GuitaristId, Name = v.Guitarist.Name, Extended = false, LinkedAccount = v.LinkedAccount, OrdinaryGrant = v.OrdinaryGrant, GrantedAt = v.GrantedAt })
        .AsNoTracking());
    }

    return await PagedList<UserVerificationDto>.CreateAsync(
      query!.OrderBy(v => v.EntityType).ThenBy(v => v.EntityId),
      parameters.Page, parameters.PageSize);
  }

  private IQueryable<UserVerificationDto> FullGrantQuery(int userId)
    => context.UserGuitarVerifications.Where(v => v.UserId == userId)
      .Select(v => new UserVerificationDto { EntityType = "Guitar", EntityId = v.GuitarId, Name = v.Guitar.Name, Extended = false, LinkedAccount = false, OrdinaryGrant = true, GrantedAt = v.GrantedAt })
      .Concat(context.UserBrandVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Brand", EntityId = v.BrandId, Name = v.Brand.Name, Extended = v.Extended, LinkedAccount = false, OrdinaryGrant = true, GrantedAt = v.GrantedAt }))
      .Concat(context.UserLuthierVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Luthier", EntityId = v.LuthierId, Name = v.Luthier.Name, Extended = v.Extended, LinkedAccount = false, OrdinaryGrant = true, GrantedAt = v.GrantedAt }))
      .Concat(context.UserGuitaristVerifications.Where(v => v.UserId == userId)
        .Select(v => new UserVerificationDto { EntityType = "Guitarist", EntityId = v.GuitaristId, Name = v.Guitarist.Name, Extended = false, LinkedAccount = v.LinkedAccount, OrdinaryGrant = v.OrdinaryGrant, GrantedAt = v.GrantedAt }));

  private static IQueryable<T> Concatenate<T>(IQueryable<T>? source, IQueryable<T> add)
    => source == null ? add : source.Concat(add);

  public Task<PagedList<VerificationRequestDto>> GetRequestsAsync(RevisionParams parameters)
    => PagedList<VerificationRequestDto>.CreateAsync(context.VerificationRequests.AsNoTracking()
      .Where(r => r.Status == VerificationRequestStatus.Pending).OrderBy(r => r.Id)
      .Select(r => new VerificationRequestDto
      {
        Id = r.Id,
        UserId = r.UserId,
        Username = r.User.UserName,
        EntityType = r.EntityType,
        EntityId = r.EntityId,
        EntityName = r.EntityName,
        Proof = r.Proof,
        CreatedAt = r.CreatedAt
      }), parameters.Page, parameters.PageSize);

  public Task<string?> TargetNameAsync(string type, int id) => type switch
  {
    "Guitar" => context.Guitars.Where(g => g.Id == id).Select(g => g.Name).SingleOrDefaultAsync(),
    "Brand" => context.Brands.Where(g => g.Id == id).Select(g => g.Name).SingleOrDefaultAsync(),
    "Luthier" => context.Luthiers.Where(g => g.Id == id).Select(g => g.Name).SingleOrDefaultAsync(),
    "Guitarist" => context.Guitarists.Where(g => g.Id == id).Select(g => g.Name).SingleOrDefaultAsync(),
    _ => Task.FromResult<string?>(null)
  };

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
      "Guitarist" => new UserGuitaristVerification { GuitaristId = input.EntityId, LinkedAccount = input.LinkedAccount, OrdinaryGrant = !input.LinkedAccount },
      _ => throw new ArgumentException("Unsupported verification entity type.", nameof(input))
    };
    grant.UserId = userId;
    grant.GrantedById = adminId;
    grant.GrantedAt = DateTime.UtcNow;
    context.Add(grant);
  }
  public void Remove(UserVerification grant) => context.Remove(grant);
}
