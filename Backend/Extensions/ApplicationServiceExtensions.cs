using System.Security.Cryptography;
using System.Security.Cryptography.X509Certificates;
using Backend.Common.Interfaces;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.DTOs.Abstract;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Backend.Repository;
using Backend.Services;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Microsoft.OpenApi.Models;

namespace Backend.Extensions;

// static allows us to use the methods inside this class without creating a new instance
public static class ApplicationServiceExtensions
{
  public static IServiceCollection AddApplicationServices(
    this IServiceCollection services,
    IConfiguration config
  )
  {
    services.AddControllers();

    // Database
    services.AddDbContext<DataContext>(opt =>
      {
        var connectionString = config.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(connectionString))
          throw new InvalidOperationException("Set ConnectionStrings__DefaultConnection for the backend and migration job.");

        opt.UseNpgsql(connectionString, options =>
        {
          if (config["DB_CA_CERT"] is { Length: > 0 } certificatePem)
            options.ConfigureDataSource(dataSource => dataSource.UseRootCertificate(ParseDatabaseCertificate(certificatePem)));
        }).UseSnakeCaseNamingConvention();
      });

    // Cross-Origin Resource Sharing
    services.AddCors();

    // Dependency Injection Registration
    services.AddScoped<IUserRepository, UserRepository>();
    services.AddScoped<UserProfileRepository>();
    services.AddScoped<IGuitarRepository, GuitarRepository>();
    services.AddScoped<ISoundProfileRepository, SoundProfileRepository>();
    services.AddScoped<DiscussionRepository>();
    services.AddScoped<TutorialRepository>();
    services.AddScoped<TutorialService>();
    services.AddScoped<TutorialTagService>();
    services.AddScoped<DiscussionNotificationRepository>();
    services.AddScoped<ILuthierRepository, LuthierRepository>();
    services.AddScoped<IPickupRepository, PickupRepository>();
    services.AddScoped<IStringSetRepository, StringSetRepository>();
    services.AddScoped<ITunerMachineHeadRepository, TunerMachineHeadRepository>();
    services.AddScoped<IGuitaristRepository, GuitaristRepository>();
    services.AddScoped<IBrandRepository, BrandRepository>();
    services.AddScoped<ICountryRepository, CountryRepository>();
    services.AddScoped<MaterialRepository>();
    services.AddScoped<MaterialConstructionGradeRepository>();
    services.AddScoped<IRevisionMetadataRepository, RevisionMetadataRepository>();

    services.AddScoped<ITokenService, TokenService>(); // create once per http request
    services.AddScoped<IUserService, UserService>();
    services.AddScoped<UserProfileService>();
    services.AddScoped<IAccountService, AccountService>();
    services.AddScoped<IAdminService, AdminService>();
    services.AddScoped<IGuitarService, GuitarService>();
    services.AddScoped<ISoundProfileService, SoundProfileService>();
    services.AddScoped<ILuthierService, LuthierService>();
    services.AddScoped<IPickupService, PickupService>();
    services.AddScoped<IStringSetService, StringSetService>();
    services.AddScoped<ITunerMachineHeadService, TunerMachineHeadService>();
    services.AddScoped<IGuitaristService, GuitaristService>();
    services.AddScoped<IBrandService, BrandService>();
    services.AddScoped<ICountryService, CountryService>();
    services.AddScoped<MaterialService>();
    services.AddScoped<MaterialConstructionGradeService>();
    services.AddScoped<GuitarBodyShapeService>();
    services.AddScoped<GuitarBracingTypeService>();
    services.AddScoped<IRevisionService, RevisionService>();
    services.AddScoped<ModerationService>();
    services.AddScoped<DiscussionService>();
    services.AddScoped<DiscussionNotificationService>();
    services.AddScoped<GuitaristLinkService>();
    services.AddRevisionContent<Guitar, GuitarRevision, GuitarCreateRevisionDto, GuitarRevisionContent>();
    services.AddRevisionContent<Tutorial, TutorialRevision, TutorialCreateRevisionDto, TutorialRevisionContent>();
    services.AddRevisionContent<Brand, BrandRevision, BrandCreateRevisionDto, BrandRevisionContent>();
    services.AddRevisionContent<Luthier, LuthierRevision, LuthierCreateRevisionDto, LuthierRevisionContent>();
    services.AddRevisionContent<Pickup, PickupRevision, PickupCreateRevisionDto, PickupRevisionContent>();
    services.AddRevisionContent<StringSet, StringSetRevision, StringSetCreateRevisionDto, StringSetRevisionContent>();
    services.AddRevisionContent<TunerMachineHead, TunerMachineHeadRevision, TunerMachineHeadCreateRevisionDto, TunerMachineHeadRevisionContent>();
    services.AddRevisionContent<Guitarist, GuitaristRevision, GuitaristCreateRevisionDto, GuitaristRevisionContent>();
    services.AddScoped<MaterialRevisionIdentitySource>();
    services.AddScoped<IRevisionIdentitySource>(provider => provider.GetRequiredService<MaterialRevisionIdentitySource>());
    services.AddScoped<MaterialConstructionGradeRevisionIdentitySource>();
    services.AddScoped<IRevisionIdentitySource>(provider => provider.GetRequiredService<MaterialConstructionGradeRevisionIdentitySource>());

    // API Documentation
    services.AddSwaggerGen(c =>
    {
      c.SwaggerDoc("v1", new OpenApiInfo
      {
        Title = "GuitarDB API",
        Version = "v1"
      });
      c.MapType<FilterGroup>(() => new OpenApiSchema
      {
        Type = "string",
        Description = "JSON filter tree with an and/or operator and an array of filter conditions or nested groups.",
        MaxLength = FilterGroup.MaxLength
      });
      c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme()
      {
        Name = "Authorization",
        Type = SecuritySchemeType.ApiKey,
        Scheme = "Bearer",
        BearerFormat = "JWT",
        In = ParameterLocation.Header,
        Description = "Enter 'Bearer <token>' in the input below.\r\n\r\nExample: \"Bearer fulltokenhere\"",
      });
      c.AddSecurityRequirement(new OpenApiSecurityRequirement {
        {
            new OpenApiSecurityScheme {
                Reference = new OpenApiReference {
                    Type = ReferenceType.SecurityScheme,
                        Id = "Bearer"
                }
            },
            new string[] {}
        }
    });
    });

    return services;
  }

  private static X509Certificate2 ParseDatabaseCertificate(string pem)
  {
    try
    {
      return X509Certificate2.CreateFromPem(pem);
    }
    catch (CryptographicException ex)
    {
      throw new InvalidOperationException("DB_CA_CERT must contain a PEM-encoded database CA certificate.", ex);
    }
  }

  private static void AddRevisionContent<TEntity, TRevision, TInput, TContent>(this IServiceCollection services)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
    where TContent : class, IRevisionContent<TEntity, TRevision, TInput>
  {
    services.AddScoped<IRevisionContent<TEntity, TRevision, TInput>, TContent>();
    services.AddScoped<IRevisionIdentitySource>(provider =>
      provider.GetRequiredService<IRevisionContent<TEntity, TRevision, TInput>>());
  }
}
