using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Common.Params;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;
using Npgsql;

namespace Backend.Tests.Integration;

public sealed class CatalogIdentityTests : ApiTest
{
  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Service_rejects_case_duplicate_in_null_group_and_database_independently_enforces_it(string type)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await Approve(moderator, type, await Submit(author, type, Content("Identity")));
    await Status(await author.PostAsJsonAsync($"/api/{type}/create", Content("IDENTITY"), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      switch (type)
      {
        case "guitars": db.Guitars.Add(new Guitar { Name = "identity" }); break;
        case "brands": db.Brands.Add(new Brand { Name = "identity" }); break;
        default: db.Luthiers.Add(new Luthier { Name = "identity" }); break;
      }
      var exception = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(exception.InnerException).SqlState);
    });
    await InDatabase(async db => Assert.Equal(1, await db.RevisionMetadatas.CountAsync(cancellationToken: TestContext.Current.CancellationToken)));
  }

  [Theory]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Different_country_groups_are_allowed_but_duplicate_country_group_is_not(string type)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    await InDatabase(async db =>
    {
      db.Countries.AddRange(new Country { Id = "US", Name = "United States" }, new Country { Id = "CA", Name = "Canada" });
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    });
    foreach (var country in new string?[] { null, "US", "CA" })
      await Approve(moderator, type, await Submit(author, type, Content("Identity", countryId: country)));
    await Status(await author.PostAsJsonAsync($"/api/{type}/create", Content("IDENTITY", countryId: "US"), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      if (type == "brands") db.Brands.Add(new Brand { Name = "identity", CountryId = "US" });
      else db.Luthiers.Add(new Luthier { Name = "identity", CountryId = "US" });
      var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
    });
  }

  [Fact]
  public async Task Guitar_identity_uses_brand_when_present_otherwise_luthier_and_preserves_brand_on_edit()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    int brandId = 0, luthierId = 0, guitarId = 0;
    await InDatabase(async db =>
    {
      var brand = new Brand { Name = "Brand" };
      var luthier = new Luthier { Name = "Maker" };
      var guitar = new Guitar { Name = "Shared model", Brand = brand };
      db.Guitars.Add(guitar);
      db.Luthiers.Add(luthier);
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
      brandId = brand.Id; luthierId = luthier.Id; guitarId = guitar.Id;
      Assert.True(await new GuitarRepository(db).ExistsAsync(new GuitarExistsParams { Name = "SHARED MODEL", BrandId = brandId, LuthierId = luthierId }));
      Assert.False(await new GuitarRepository(db).ExistsAsync(new GuitarExistsParams { Name = "SHARED MODEL", LuthierId = luthierId }));
      db.Guitars.Add(new Guitar { Name = "Shared model", LuthierId = luthierId });
      db.Guitars.Add(new Guitar { Name = "Shared model" });
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    });
    await Submit(author, "guitars", Content("Pending branded"));
    await InDatabase(async db =>
    {
      var revision = await db.GuitarRevisions.Include(r => r.RevisionMetadata).SingleAsync(cancellationToken: TestContext.Current.CancellationToken);
      revision.Name = "Shared model";
      revision.BrandId = brandId;
      revision.GuitarId = guitarId;
      revision.RevisionMetadata.Status = Backend.Enums.RevisionStatus.Committed;
      revision.RevisionMetadata.Version = 1;
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
    });
    var update = await Submit(author, "guitars", Content("Renamed model", luthierId: luthierId, brandId: brandId), guitarId);
    await Approve(moderator, "guitars", update, guitarId);
    await InDatabase(async db =>
    {
      var guitar = await db.Guitars.SingleAsync(g => g.Id == guitarId, cancellationToken: TestContext.Current.CancellationToken);
      Assert.Equal(brandId, guitar.BrandId);
      Assert.Equal(luthierId, guitar.LuthierId);
      Assert.Equal(brandId, (await db.GuitarRevisions.SingleAsync(r => r.Id == update.GetProperty("id").GetInt32(), cancellationToken: TestContext.Current.CancellationToken)).BrandId);
      db.Guitars.Add(new Guitar { Name = "RENAMED MODEL", BrandId = brandId });
      var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
    });
  }

  [Fact]
  public async Task Guitar_brand_assignment_editing_and_clearing_are_snapshotted_compared_and_only_published_on_approval()
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var firstBrand = (await Approve(moderator, "brands", await Submit(author, "brands", Content("First brand"))))
      .GetProperty("id").GetInt32();
    var secondBrand = (await Approve(moderator, "brands", await Submit(author, "brands", Content("Second brand"))))
      .GetProperty("id").GetInt32();
    var initial = await Submit(author, "guitars", Content(brandId: firstBrand));
    Assert.Equal(firstBrand, initial.GetProperty("brand").GetProperty("id").GetInt32());
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync("/api/guitars", cancellationToken: TestContext.Current.CancellationToken)));
    var guitarId = (await Approve(moderator, "guitars", initial)).GetProperty("id").GetInt32();
    var pending = await Submit(author, "guitars", Content(brandId: secondBrand), guitarId);
    var pendingId = pending.GetProperty("id").GetInt32();
    Assert.Equal(secondBrand, pending.GetProperty("brand").GetProperty("id").GetInt32());
    var catalog = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(firstBrand, catalog.GetProperty("brand").GetProperty("id").GetInt32());
    var diff = await Read<JsonElement>(await author.GetAsync(
      $"/api/guitars/{guitarId}/revisions/diff?revisionId1={pendingId}&revisionId2={initial.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(firstBrand, diff.GetProperty("changes").GetProperty("brand").GetProperty("old").GetProperty("id").GetInt32());
    Assert.Equal(secondBrand, diff.GetProperty("changes").GetProperty("brand").GetProperty("new").GetProperty("id").GetInt32());

    var cleared = await Read<JsonElement>(await author.PatchAsJsonAsync($"/api/guitars/revisions/{pendingId}/edit",
      Content(brandId: null, rowVersion: pending.GetProperty("rowVersion").GetUInt32()), cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(JsonValueKind.Null, cleared.GetProperty("brand").ValueKind);
    await Status(await author.PatchAsJsonAsync($"/api/guitars/revisions/{pendingId}/edit",
      Content(brandId: secondBrand, rowVersion: pending.GetProperty("rowVersion").GetUInt32()), cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Approve(moderator, "guitars", cleared, guitarId);
    var published = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(JsonValueKind.Null, published.GetProperty("brand").ValueKind);
    var removal = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/guitars/{guitarId}/revisions/diff?revisionId1={initial.GetProperty("id")}&revisionId2={pendingId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(firstBrand, removal.GetProperty("changes").GetProperty("brand").GetProperty("old").GetProperty("id").GetInt32());
    Assert.Equal(JsonValueKind.Null, removal.GetProperty("changes").GetProperty("brand").GetProperty("new").ValueKind);

    await Approve(moderator, "guitars", await Submit(author, "guitars", Content(brandId: secondBrand), guitarId), guitarId);
    published = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(secondBrand, published.GetProperty("brand").GetProperty("id").GetInt32());
    var committedInitial = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/guitars/revisions/{initial.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(firstBrand, committedInitial.GetProperty("brand").GetProperty("id").GetInt32());
  }

  [Fact]
  public async Task Pending_maker_dependencies_resolve_atomically_and_public_filters_use_the_published_makers()
  {
    static string Filters(params object[] items)
      => Uri.EscapeDataString(JsonSerializer.Serialize(new { @operator = "and", items }));

    var ct = TestContext.Current.CancellationToken;
    using var author = await Member();
    using var anotherUser = await Member("OtherAuthor");
    using var moderator = await Member("Reviewer", "Moderator");
    var brand = await Submit(author, "brands", Content("Proposal brand"));
    var maker = await Submit(author, "luthiers", Content("Proposal maker"));
    var brandRevisionId = brand.GetProperty("id").GetInt32();
    var luthierRevisionId = maker.GetProperty("id").GetInt32();
    var input = new { name = "Shared model", comment = "From a maker catalog", brandRevisionId, luthierRevisionId };
    await Status(await anotherUser.PostAsJsonAsync("/api/guitars/create", input, ct), HttpStatusCode.BadRequest);
    await Status(await author.PostAsJsonAsync("/api/guitars/create",
      new { input.name, input.comment, brandRevisionId = luthierRevisionId }, ct), HttpStatusCode.BadRequest);
    var pending = await Submit(author, "guitars", input);
    var id = pending.GetProperty("id").GetInt32();
    var rowVersion = pending.GetProperty("rowVersion").GetUInt32();
    Assert.Equal(2, pending.GetProperty("dependencies").GetArrayLength());
    var brandId = (await Approve(moderator, "brands", brand)).GetProperty("id").GetInt32();
    await Status(await moderator.PostAsJsonAsync($"/api/guitars/revisions/{id}/approve", new { rowVersion }, ct), HttpStatusCode.BadRequest);

    var unchanged = await Read<JsonElement>(await author.GetAsync($"/api/guitars/revisions/{id}", ct));
    Assert.Equal("Pending", unchanged.GetProperty("status").GetString());
    Assert.Equal(rowVersion, unchanged.GetProperty("rowVersion").GetUInt32());
    Assert.Equal(JsonValueKind.Null, unchanged.GetProperty("brand").ValueKind);
    Assert.Equal(2, unchanged.GetProperty("dependencies").GetArrayLength());
    var brandFilters = Filters(new { field = "brandId", value = brandId });
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/guitars?filters={brandFilters}", ct)));

    var makerId = (await Approve(moderator, "luthiers", maker)).GetProperty("id").GetInt32();
    var guitar = await Approve(moderator, "guitars", pending);
    var guitarId = guitar.GetProperty("id").GetInt32();
    Assert.Equal(brandId, guitar.GetProperty("brand").GetProperty("id").GetInt32());
    Assert.Equal(makerId, guitar.GetProperty("luthier").GetProperty("id").GetInt32());
    await Approve(moderator, "guitars", await Submit(author, "guitars", Content("Brand only", brandId: brandId)));
    await Approve(moderator, "guitars", await Submit(author, "guitars", Content("Luthier only", luthierId: makerId)));
    var luthierFilters = Filters(new { field = "luthierId", value = makerId });
    var bothFilters = Filters(new { field = "brandId", value = brandId }, new { field = "luthierId", value = makerId });
    Assert.Equal(2, (await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/guitars?filters={brandFilters}", ct))).Length);
    Assert.Equal(2, (await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/guitars?filters={luthierFilters}", ct))).Length);
    using var page = await Anonymous.GetAsync($"/api/guitars?filters={bothFilters}&name=shared&pageSize=1", ct);
    Assert.Equal(guitarId, Assert.Single(await Read<JsonElement[]>(page)).GetProperty("id").GetInt32());
    using var pagination = JsonDocument.Parse(page.Headers.GetValues("Pagination").Single());
    Assert.Equal(1, pagination.RootElement.GetProperty("totalItems").GetInt32());
    await Status(await Anonymous.GetAsync($"/api/guitars?filters={Filters(new { field = "brandId", value = 0 })}", ct), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Database_and_repository_agree_on_distinct_guitar_owners_and_reject_duplicate_luthier_groups()
  {
    await InDatabase(async db =>
    {
      var firstBrand = new Brand { Name = "First brand" };
      var secondBrand = new Brand { Name = "Second brand" };
      var firstMaker = new Luthier { Name = "First maker" };
      var secondMaker = new Luthier { Name = "Second maker" };
      db.AddRange(firstBrand, secondBrand, firstMaker, secondMaker);
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
      db.Guitars.AddRange(
        new Guitar { Name = "Same model", Brand = firstBrand, Luthier = firstMaker },
        new Guitar { Name = "Same model", Brand = secondBrand },
        new Guitar { Name = "Same model", Luthier = firstMaker },
        new Guitar { Name = "Same model", Luthier = secondMaker },
        new Guitar { Name = "Same model" });
      await db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken);
      var repository = new GuitarRepository(db);
      foreach (var identity in new[]
      {
        new GuitarExistsParams { Name = "SAME MODEL", BrandId = firstBrand.Id, LuthierId = secondMaker.Id },
        new GuitarExistsParams { Name = "SAME MODEL", BrandId = secondBrand.Id },
        new GuitarExistsParams { Name = "SAME MODEL", LuthierId = firstMaker.Id },
        new GuitarExistsParams { Name = "SAME MODEL", LuthierId = secondMaker.Id },
        new GuitarExistsParams { Name = "SAME MODEL" }
      }) Assert.True(await repository.ExistsAsync(identity));
      db.Guitars.Add(new Guitar { Name = "SAME MODEL", Luthier = firstMaker });
      var error = await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(PostgresErrorCodes.UniqueViolation, Assert.IsType<PostgresException>(error.InnerException).SqlState);
    });
    await InDatabase(async db => Assert.Equal(5, await db.Guitars.CountAsync(cancellationToken: TestContext.Current.CancellationToken)));
  }
}
