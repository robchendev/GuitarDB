using System.Text.Json;
using Backend.Common.Params;
using Backend.Data;
using Backend.DTOs;
using Backend.DTOs.Interfaces;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Services;
using Backend.Repository;
using Backend.Tests.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql;

namespace Backend.Tests.Repository;

[Collection("PostgreSQL")]
public class PostgreSqlCountryTests(PostgreSqlFixture fixture)
{
  [PostgreSqlFact]
  public async Task InitialAndForwardMigrationsRoundTripOnPlainPostgreSql()
  {
    await using var isolated = new PostgreSqlFixture();
    await isolated.InitializeAsync();
    await using var context = isolated.CreateContext();
    var migrator = context.GetService<IMigrator>();

    Assert.Equal(2, (await context.Database.GetAppliedMigrationsAsync()).Count());
    await migrator.MigrateAsync("InitialCreate");
    Assert.Single(await context.Database.GetAppliedMigrationsAsync());
    await migrator.MigrateAsync("0");
    Assert.Empty(await context.Database.GetAppliedMigrationsAsync());
    await context.Database.MigrateAsync();
    context.Countries.Add(new Country { Id = "ca", Name = "Canada" });
    await context.SaveChangesAsync();

    Assert.Equal(2, (await context.Database.GetAppliedMigrationsAsync()).Count());
    Assert.Equal("Canada", await context.Countries.Select(c => c.Name).SingleAsync());
    Assert.Equal(["plpgsql"], await context.Database
      .SqlQueryRaw<string>("SELECT extname::text AS \"Value\" FROM pg_extension ORDER BY extname")
      .ToListAsync());
  }

  [PostgreSqlFact]
  public async Task ListsDetailsAndRevisionSnapshotsProjectStoredCountryFromFreshContexts()
  {
    await AssertCountryReadsAsync("us", "cn");
    await AssertCountryReadsAsync(null, null);
  }

  private async Task AssertCountryReadsAsync(string? liveCountryId, string? revisionCountryId)
  {
    await using var setup = fixture.CreateContext();
    var name = Guid.NewGuid().ToString("N");
    var brand = new Brand { Name = name, CountryId = liveCountryId };
    var luthier = new Luthier { Name = name, CountryId = liveCountryId };
    var guitar = new Guitar { Name = name, CountryId = liveCountryId };
    var brandMetadata = new RevisionMetadata { Status = RevisionStatus.Committed };
    var luthierMetadata = new RevisionMetadata { Status = RevisionStatus.Committed };
    var guitarMetadata = new RevisionMetadata { Status = RevisionStatus.Committed };
    setup.AddRange(brand, luthier, guitar, brandMetadata, luthierMetadata, guitarMetadata);
    await setup.SaveChangesAsync();
    setup.AddRange(
      new BrandRevision(brandMetadata.Id) { Name = name, BrandId = brand.Id, CountryId = revisionCountryId },
      new LuthierRevision(luthierMetadata.Id) { Name = name, LuthierId = luthier.Id, CountryId = revisionCountryId },
      new GuitarRevision(guitarMetadata.Id) { Name = name, GuitarId = guitar.Id, CountryId = revisionCountryId });
    await setup.SaveChangesAsync();

    await using var reads = fixture.CreateContext();
    var brands = new BrandRepository(reads);
    var luthiers = new LuthierRepository(reads);
    var guitars = new GuitarRepository(reads);
    AssertCountry(liveCountryId, (await brands.GetByIdAsync(brand.Id))!.Country);
    AssertCountry(liveCountryId, (await luthiers.GetByIdAsync(luthier.Id))!.Country);
    AssertCountry(liveCountryId, (await guitars.GetByIdAsync(guitar.Id))!.Country);
    AssertCountry(liveCountryId, Assert.Single(await brands.GetAllAsync(new BrandSearchParams { Name = name })).Country);
    AssertCountry(liveCountryId, Assert.Single(await luthiers.GetAllAsync(new LuthierSearchParams { Name = name })).Country);
    AssertCountry(liveCountryId, Assert.Single(await guitars.GetAllAsync(new GuitarSearchParams { Name = name })).Country);
    var brandSnapshot = await brands.GetRevisionSnapshotAsync(brandMetadata.Id, false);
    Assert.Equal(brand.Id, brandSnapshot!.BrandId);
    AssertCountry(revisionCountryId, brandSnapshot.Country);
    AssertCountry(revisionCountryId, (await luthiers.GetRevisionSnapshotAsync(luthierMetadata.Id, false))!.Country);
    AssertCountry(revisionCountryId, (await guitars.GetRevisionSnapshotAsync(guitarMetadata.Id, false))!.Country);
  }

  [PostgreSqlFact]
  public async Task BrandCountrySelectionEditingAndClearingSurviveBothApprovalPaths()
  {
    await AssertBrandLifecycleAsync("cn");
    await AssertBrandLifecycleAsync(null);
  }

  private async Task AssertBrandLifecycleAsync(string? targetCountryId)
  {
    await using var context = fixture.CreateContext();
    var service = PostgreSqlFixture.CreateBrandService(context);
    var dto = new BrandCreateRevisionDto
    {
      Name = Guid.NewGuid().ToString("N"), CountryId = "us", Comment = "Create"
    };
    var initial = await service.CreateInitialRevisionAsync(dto, fixture.Author);
    Assert.True(initial.IsSuccess, initial.Message);
    AssertCountry("us", initial.Data!.Country);
    var initialSnapshot = await service.GetRevisionSnapshotAsync(initial.Data.Id, fixture.Author);
    var approved = await service.ApproveCreateRevisionAsync(
      initial.Data.Id, initialSnapshot.Data!.RowVersion, fixture.Author);
    Assert.True(approved.IsSuccess, approved.Message);
    AssertCountry("us", approved.Data!.Country);
    var brandId = approved.Data.Id;

    dto.CountryId = targetCountryId == null ? "cn" : null;
    var pending = await service.CreateRevisionAsync(brandId, dto, fixture.Author);
    Assert.True(pending.IsSuccess, pending.Message);
    AssertCountry(dto.CountryId, pending.Data!.Country);
    dto.CountryId = targetCountryId;
    var edited = await service.UpdateRevisionAsync(pending.Data.Id, dto, fixture.Author);
    Assert.True(edited.IsSuccess, edited.Message);
    AssertCountry(targetCountryId, edited.Data!.Country);

    await using (var beforeApproval = fixture.CreateContext())
    {
      Assert.Equal("us", (await beforeApproval.Brands.FindAsync(brandId))!.CountryId);
      Assert.Equal(targetCountryId, (await beforeApproval.BrandRevisions.FindAsync(pending.Data.Id))!.CountryId);
    }

    var snapshot = await service.GetRevisionSnapshotAsync(pending.Data.Id, fixture.Author);
    var diff = await service.GetRevisionDiffAsync(initial.Data.Id, pending.Data.Id, brandId, fixture.Author);
    Assert.True(diff.IsSuccess, diff.Message);
    AssertCountry("us", Assert.IsType<CountryExcerptDto>(diff.Data!.Changes["country"].Old));
    AssertCountry(targetCountryId, diff.Data.Changes["country"].New as CountryExcerptDto);
    var updated = await service.ApproveUpdateRevisionAsync(
      brandId, pending.Data.Id, snapshot.Data!.RowVersion, fixture.Author);
    Assert.True(updated.IsSuccess, updated.Message);
    AssertCountry(targetCountryId, updated.Data!.Country);

    await using var persisted = fixture.CreateContext();
    Assert.Equal(targetCountryId, (await persisted.Brands.FindAsync(brandId))!.CountryId);
    AssertCountry(targetCountryId,
      (await new BrandRepository(persisted).GetRevisionSnapshotAsync(pending.Data.Id, false))!.Country);
    Assert.Equal(RevisionStatus.Committed,
      (await persisted.RevisionMetadatas.FindAsync(pending.Data.Id))!.Status);
  }

  [PostgreSqlFact]
  public async Task GuitarCountryInputsPersistAndOmittedOrNullCountryIsCleared()
  {
    foreach (var (country, explicitNull) in new (string?, bool)[] { ("cn", false), (null, false), (null, true) })
    {
      await using var context = fixture.CreateContext();
      var name = Guid.NewGuid().ToString("N");
      await AssertCountryLifecycleAsync(
        context, PostgreSqlFixture.CreateGuitarService(context),
        id => CreateInput<GuitarCreateRevisionDto>(name, id, explicitNull),
        dto => dto.Id, dto => dto.Country, snapshot => snapshot.Country, country);
    }
  }

  [PostgreSqlFact]
  public async Task LuthierCountryInputsPersistAndOmittedOrNullCountryIsCleared()
  {
    foreach (var (country, explicitNull) in new (string?, bool)[] { ("cn", false), (null, false), (null, true) })
    {
      await using var context = fixture.CreateContext();
      var name = Guid.NewGuid().ToString("N");
      await AssertCountryLifecycleAsync(
        context, PostgreSqlFixture.CreateLuthierService(context),
        id => CreateInput<LuthierCreateRevisionDto>(name, id, explicitNull),
        dto => dto.Id, dto => dto.Country, snapshot => snapshot.Country, country);
    }
  }

  private async Task AssertCountryLifecycleAsync<TDto, TSearch, TSnapshot, TInput>(
    DataContext context,
    IRevisableEntityService<TDto, TSearch, TSnapshot, TInput> service,
    Func<string?, TInput> createInput,
    Func<TDto, int> getId,
    Func<TDto, CountryExcerptDto?> liveCountry,
    Func<TSnapshot, CountryExcerptDto?> revisionCountry,
    string? targetCountryId)
    where TDto : class
    where TSearch : PaginationParams
    where TSnapshot : class, IRevisionSnapshotDto
  {
    var before = await context.RevisionMetadatas.CountAsync();
    var invalidInitial = await service.CreateInitialRevisionAsync(createInput("zz"), fixture.Author);
    Assert.Equal(400, invalidInitial.StatusCode);
    Assert.Equal("Country ID zz does not exist.", invalidInitial.Message);
    Assert.Equal(before, await context.RevisionMetadatas.CountAsync());

    var initial = await service.CreateInitialRevisionAsync(createInput("us"), fixture.Author);
    Assert.True(initial.IsSuccess, initial.Message);
    AssertCountry("us", revisionCountry(initial.Data!));
    var snapshot = await service.GetRevisionSnapshotAsync(initial.Data!.Id, fixture.Author);
    var approved = await service.ApproveCreateRevisionAsync(initial.Data.Id, snapshot.Data!.RowVersion, fixture.Author);
    Assert.True(approved.IsSuccess, approved.Message);
    AssertCountry("us", liveCountry(approved.Data!));
    var entityId = getId(approved.Data!);
    var invalidRevision = await service.CreateRevisionAsync(entityId, createInput("zz"), fixture.Author);
    Assert.Equal(400, invalidRevision.StatusCode);
    Assert.Equal("Country ID zz does not exist.", invalidRevision.Message);

    var pendingCountry = targetCountryId == null ? "cn" : null;
    var pending = await service.CreateRevisionAsync(entityId, createInput(pendingCountry), fixture.Author);
    Assert.True(pending.IsSuccess, pending.Message);
    AssertCountry(pendingCountry, revisionCountry(pending.Data!));
    var invalidEdit = await service.UpdateRevisionAsync(pending.Data!.Id, createInput("zz"), fixture.Author);
    Assert.Equal(400, invalidEdit.StatusCode);
    Assert.Equal("Country ID zz does not exist.", invalidEdit.Message);
    context.ChangeTracker.Clear();
    var unchanged = await service.GetRevisionSnapshotAsync(pending.Data.Id, fixture.Author);
    AssertCountry(pendingCountry, revisionCountry(unchanged.Data!));

    var edited = await service.UpdateRevisionAsync(pending.Data.Id, createInput(targetCountryId), fixture.Author);
    Assert.True(edited.IsSuccess, edited.Message);
    AssertCountry(targetCountryId, revisionCountry(edited.Data!));
    context.ChangeTracker.Clear();
    AssertCountry("us", liveCountry((await service.GetByIdAsync(entityId)).Data!));
    var editedSnapshot = await service.GetRevisionSnapshotAsync(pending.Data.Id, fixture.Author);
    AssertCountry(targetCountryId, revisionCountry(editedSnapshot.Data!));
    var diff = await service.GetRevisionDiffAsync(initial.Data.Id, pending.Data.Id, entityId, fixture.Author);
    Assert.True(diff.IsSuccess, diff.Message);
    AssertCountry("us", Assert.IsType<CountryExcerptDto>(diff.Data!.Changes["country"].Old));
    AssertCountry(targetCountryId, diff.Data.Changes["country"].New as CountryExcerptDto);
    var updated = await service.ApproveUpdateRevisionAsync(
      entityId, pending.Data.Id, editedSnapshot.Data!.RowVersion, fixture.Author);
    Assert.True(updated.IsSuccess, updated.Message);
    AssertCountry(targetCountryId, liveCountry(updated.Data!));
    context.ChangeTracker.Clear();
    AssertCountry(targetCountryId, liveCountry((await service.GetByIdAsync(entityId)).Data!));
    AssertCountry(targetCountryId,
      revisionCountry((await service.GetRevisionSnapshotAsync(pending.Data.Id, fixture.Author)).Data!));
  }

  private static TInput CreateInput<TInput>(string name, string? countryId, bool explicitNull)
  {
    var properties = new Dictionary<string, object?> { ["name"] = name, ["comment"] = "Country revision" };
    if (countryId != null || explicitNull)
      properties["countryId"] = countryId;
    return JsonSerializer.Deserialize<TInput>(JsonSerializer.Serialize(properties),
      new JsonSerializerOptions(JsonSerializerDefaults.Web))!;
  }

  [PostgreSqlFact]
  public async Task InvalidBrandCountryIsRejectedBeforeRevisionMetadataIsPersisted()
  {
    await using var context = fixture.CreateContext();
    var country = await new CountryRepository(context).GetByIdAsync("us");
    AssertCountry("us", country);
    var before = await context.RevisionMetadatas.CountAsync();
    var result = await PostgreSqlFixture.CreateBrandService(context).CreateInitialRevisionAsync(
      new BrandCreateRevisionDto { Name = Guid.NewGuid().ToString("N"), CountryId = "zz", Comment = "Invalid" },
      fixture.Author);

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Equal(before, await context.RevisionMetadatas.CountAsync());
  }

  [PostgreSqlFact]
  public async Task ConcurrentDuplicateApprovalsKeepOneBrandAndPreserveTheCurrentConflictResponse()
  {
    await using var first = fixture.CreateContext();
    await using var second = fixture.CreateContext();
    var firstService = PostgreSqlFixture.CreateBrandService(first);
    var secondService = PostgreSqlFixture.CreateBrandService(second);
    var dto = new BrandCreateRevisionDto
    {
      Name = Guid.NewGuid().ToString("N"), CountryId = "us", Comment = "Concurrent"
    };
    var firstPending = await firstService.CreateInitialRevisionAsync(dto, fixture.Author);
    var secondPending = await secondService.CreateInitialRevisionAsync(dto, fixture.Author);
    Assert.True(firstPending.IsSuccess, firstPending.Message);
    Assert.True(secondPending.IsSuccess, secondPending.Message);
    var firstSnapshot = await firstService.GetRevisionSnapshotAsync(firstPending.Data!.Id, fixture.Author);
    var secondSnapshot = await secondService.GetRevisionSnapshotAsync(secondPending.Data!.Id, fixture.Author);

    var approvals = await Task.WhenAll(
      firstService.ApproveCreateRevisionAsync(firstPending.Data.Id, firstSnapshot.Data!.RowVersion, fixture.Author),
      secondService.ApproveCreateRevisionAsync(secondPending.Data.Id, secondSnapshot.Data!.RowVersion, fixture.Author));

    Assert.Single(approvals, a => a.IsSuccess);
    Assert.Equal(500, Assert.Single(approvals, a => !a.IsSuccess).StatusCode);
    await using var verification = fixture.CreateContext();
    Assert.Equal(1, await verification.Brands.CountAsync(b => b.Name == dto.Name && b.CountryId == "us"));
    var ids = new[] { firstPending.Data.Id, secondPending.Data.Id };
    var statuses = await verification.RevisionMetadatas
      .Where(m => ids.Contains(m.Id)).Select(m => m.Status).ToListAsync();
    Assert.Contains(RevisionStatus.Committed, statuses);
    Assert.Contains(RevisionStatus.Pending, statuses);
  }

  [PostgreSqlFact]
  public async Task ExistingNullableAndCaseSensitiveDatabaseIndexesRemainUnchanged()
  {
    await using var context = fixture.CreateContext();
    var name = Guid.NewGuid().ToString("N");
    context.Brands.AddRange(
      new Brand { Name = name },
      new Brand { Name = name },
      new Brand { Name = name, CountryId = "us" },
      new Brand { Name = name.ToUpperInvariant(), CountryId = "us" });
    await context.SaveChangesAsync();

    Assert.Equal(2, await context.Brands.CountAsync(b => b.Name == name && b.CountryId == null));
    Assert.Equal(2, await context.Brands.CountAsync(b => b.Name.ToLower() == name && b.CountryId == "us"));
    Assert.True(await new BrandRepository(context).ExistsAsync(new BrandExistsParams { Name = name, CountryId = "us" }));
  }

  [PostgreSqlFact]
  public async Task CountryAndLuthierDeletionStayRestrictedWhileVotesCascadeAndHistorySurvives()
  {
    await using var context = fixture.CreateContext();
    var country = new Country { Id = "ca", Name = "Canada" };
    var luthier = new Luthier { Name = Guid.NewGuid().ToString("N"), Country = country };
    var guitar = new Guitar { Name = Guid.NewGuid().ToString("N"), Luthier = luthier, Country = country };
    var metadata = new RevisionMetadata { Status = RevisionStatus.Committed };
    var vote = new SoundProfileVote { Guitar = guitar };
    context.AddRange(country, luthier, guitar, metadata, vote);
    await context.SaveChangesAsync();
    var revision = new GuitarRevision(metadata.Id) { Name = guitar.Name, GuitarId = guitar.Id };
    context.GuitarRevisions.Add(revision);
    await context.SaveChangesAsync();
    context.ChangeTracker.Clear();

    var countryError = await Assert.ThrowsAsync<PostgresException>(() =>
      context.Countries.Where(c => c.Id == country.Id).ExecuteDeleteAsync());
    Assert.Equal(PostgresErrorCodes.ForeignKeyViolation, countryError.SqlState);
    var luthierError = await Assert.ThrowsAsync<PostgresException>(() =>
      context.Luthiers.Where(l => l.Id == luthier.Id).ExecuteDeleteAsync());
    Assert.Equal(PostgresErrorCodes.ForeignKeyViolation, luthierError.SqlState);
    Assert.Equal(1, await context.Guitars.Where(g => g.Id == guitar.Id).ExecuteDeleteAsync());
    Assert.Equal(0, await context.SoundProfileVotes.CountAsync(v => v.Id == vote.Id));
    Assert.Null((await context.GuitarRevisions.SingleAsync(r => r.Id == revision.Id)).GuitarId);
    Assert.True(await context.RevisionMetadatas.AnyAsync(m => m.Id == metadata.Id));
    Assert.Equal(1, await context.RevisionMetadatas.Where(m => m.Id == metadata.Id).ExecuteDeleteAsync());
    Assert.Equal(0, await context.GuitarRevisions.CountAsync(r => r.Id == revision.Id));
  }

  [PostgreSqlFact]
  public async Task PendingCountrySnapshotsStillRequireAuthorOrModeratorAccess()
  {
    await using var context = fixture.CreateContext();
    var service = PostgreSqlFixture.CreateBrandService(context);
    var pending = await service.CreateInitialRevisionAsync(new BrandCreateRevisionDto
    {
      Name = Guid.NewGuid().ToString("N"), CountryId = "us", Comment = "Pending"
    }, fixture.Author);
    Assert.True(pending.IsSuccess, pending.Message);

    await using var reads = fixture.CreateContext();
    var repository = new BrandRepository(reads);
    Assert.Null(await repository.GetRevisionSnapshotAsync(pending.Data!.Id, false));
    Assert.Null(await repository.GetRevisionSnapshotAsync(pending.Data.Id, false, fixture.AuthorId + 100));
    AssertCountry("us", (await repository.GetRevisionSnapshotAsync(pending.Data.Id, false, fixture.AuthorId))!.Country);
    AssertCountry("us", (await repository.GetRevisionSnapshotAsync(pending.Data.Id, true))!.Country);
  }

  private static void AssertCountry(string? id, CountryExcerptDto? country)
  {
    Assert.Equal(id, country?.Id);
    if (id != null)
      Assert.Equal(id == "us" ? "United States" : "China", country!.Name);
  }
}
