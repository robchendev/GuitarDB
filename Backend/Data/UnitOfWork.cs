using Backend.Interfaces;
using Backend.Interfaces.Repository;

namespace Backend.Data;

public class UnitOfWork(
  DataContext context,
  IUserRepository userRepository,
  IGuitarRepository guitarRepository,
  ILuthierRepository luthierRepository,
  IBrandRepository brandRepository,
  ICountryRepository countryRepository
) : IUnitOfWork
{
  public IUserRepository UserRepository => userRepository;
  public IGuitarRepository GuitarRepository => guitarRepository;
  public ILuthierRepository LuthierRepository => luthierRepository;
  public IBrandRepository BrandRepository => brandRepository;
  public ICountryRepository CountryRepository => countryRepository;

  public async Task<bool> SaveAllAsync()
  {
    return await context.SaveChangesAsync() > 0;
  }

  public bool HasChanges()
  {
    return context.ChangeTracker.HasChanges();
  }
}
