using System.Runtime.CompilerServices;
using System.Security.Claims;
using Backend.Data;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Interfaces.Repository;
using Backend.Repository;
using Backend.Services;
using Microsoft.EntityFrameworkCore;
using Moq;
using Npgsql;

namespace Backend.Tests.Data;

public sealed class PostgreSqlFactAttribute : FactAttribute
{
  public PostgreSqlFactAttribute(
    [CallerFilePath] string? sourceFilePath = null,
    [CallerLineNumber] int sourceLineNumber = -1) : base(sourceFilePath, sourceLineNumber)
  {
    if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("GUITARDB_TEST_POSTGRES")))
      Skip = "Set GUITARDB_TEST_POSTGRES to a disposable PostgreSQL server with permission to create test databases.";
  }
}

[CollectionDefinition("PostgreSQL")]
public class PostgreSqlCollection : ICollectionFixture<PostgreSqlFixture> { }

public sealed class PostgreSqlFixture : IAsyncLifetime
{
  private readonly string databaseName = "guitardb_test_" + Guid.NewGuid().ToString("N");
  private string adminConnectionString = string.Empty;
  private string connectionString = string.Empty;
  public int AuthorId { get; private set; }
  public ClaimsPrincipal Author => new(new ClaimsIdentity(
    [new Claim(ClaimTypes.NameIdentifier, AuthorId.ToString())], "Test"));

  public async ValueTask InitializeAsync()
  {
    adminConnectionString = Environment.GetEnvironmentVariable("GUITARDB_TEST_POSTGRES")
      ?? throw new InvalidOperationException("GUITARDB_TEST_POSTGRES must identify a disposable PostgreSQL server.");
    var connection = new NpgsqlConnectionStringBuilder(adminConnectionString)
    {
      Database = databaseName,
      Pooling = false
    };
    connectionString = connection.ConnectionString;

    await using var admin = new NpgsqlConnection(adminConnectionString);
    await admin.OpenAsync();
    await using var command = new NpgsqlCommand($"CREATE DATABASE \"{databaseName}\"", admin);
    await command.ExecuteNonQueryAsync();

    try
    {
      await using var context = CreateContext();
      await context.Database.MigrateAsync();
      var author = new User { UserName = "country-test-author" };
      context.Users.Add(author);
      context.Countries.AddRange(
        new Country { Id = "us", Name = "United States" },
        new Country { Id = "cn", Name = "China" });
      await context.SaveChangesAsync();
      AuthorId = author.Id;
    }
    catch
    {
      await DisposeAsync();
      throw;
    }
  }

  public DataContext CreateContext() => new(new DbContextOptionsBuilder<DataContext>()
    .UseNpgsql(connectionString)
    .UseSnakeCaseNamingConvention()
    .Options);

  public static BrandService CreateBrandService(DataContext context) => new(CreateUnitOfWork(context));
  public static GuitarService CreateGuitarService(DataContext context) => new(CreateUnitOfWork(context));
  public static LuthierService CreateLuthierService(DataContext context) => new(CreateUnitOfWork(context));

  private static UnitOfWork CreateUnitOfWork(DataContext context)
  {
    return new UnitOfWork(
      context,
      Mock.Of<IUserRepository>(),
      new GuitarRepository(context),
      new LuthierRepository(context),
      new BrandRepository(context),
      new CountryRepository(context),
      new RevisionMetadataRepository(context));
  }

  public async ValueTask DisposeAsync()
  {
    await using var admin = new NpgsqlConnection(adminConnectionString);
    await admin.OpenAsync();
    await using var command = new NpgsqlCommand($"DROP DATABASE \"{databaseName}\" WITH (FORCE)", admin);
    await command.ExecuteNonQueryAsync();
  }
}
