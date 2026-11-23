using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Data;
using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Enums;
using Backend.RateLimiting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;

namespace Backend.Tests.Integration;

public sealed class QueryAndDeletionTests : ApiTest
{
  private readonly ReadCounter reads = new();
  protected override void ConfigureServices(IServiceCollection services)
    => services.AddDbContext<DataContext>(options => options.AddInterceptors(reads));

  [Fact]
  public async Task Every_material_filter_matches_its_own_column_and_preserves_directory_validation_and_groups()
  {
    using var filterHost = Factory.WithWebHostBuilder(builder =>
      builder.ConfigureTestServices(services =>
        services.PostConfigure<ApiRateLimitOptions>(options =>
        {
          options.Requests.Value = 100;
          options.DirectoryReads.Value = 100;
        })));
    using var client = filterHost.CreateClient();
    string[] fields =
    [
      "fingerboardMaterialId", "fingerboardMaterialConstructionId", "fingerboardMaterialGradeId",
      "neckMaterialId", "neckMaterialConstructionId", "neckMaterialGradeId",
      "topMaterialId", "topMaterialConstructionId", "topMaterialGradeId",
      "backMaterialId", "backMaterialConstructionId", "backMaterialGradeId",
      "sidesMaterialId", "sidesMaterialConstructionId", "sidesMaterialGradeId",
      "bridgeMaterialId", "bridgeMaterialConstructionId", "bridgeMaterialGradeId",
      "bindingMaterialId", "saddleMaterialId", "nutMaterialId", "bridgePinMaterialId"
    ];
    var material = new Material { Name = "Rosewood" };
    var other = new Material { Name = "Other material" };
    var construction = new MaterialConstruction { Name = "Solid" };
    var grade = new MaterialGrade { Name = "AAA" };
    var matches = new Dictionary<string, Guitar>(StringComparer.Ordinal);
    await InDatabase(async db =>
    {
      db.Materials.AddRange(material, other);
      db.MaterialConstructions.Add(construction);
      db.MaterialGrades.Add(grade);
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      foreach (var field in fields)
      {
        var guitar = new Guitar { Name = field };
        db.Guitars.Add(guitar);
        var property = char.ToUpperInvariant(field[0]) + field[1..];
        db.Entry(guitar).Property(property).CurrentValue = Value(field);
        if (field.Contains("Construction", StringComparison.Ordinal) || field.Contains("Grade", StringComparison.Ordinal))
          db.Entry(guitar).Property(property.Replace("Construction", "").Replace("Grade", "")).CurrentValue = other.Id;
        matches.Add(field, guitar);
      }
      db.Guitars.Add(new Guitar { Name = "No materials" });
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });
    foreach (var field in fields)
    {
      using var response = await client.GetAsync($"/api/guitars?filters={Filters("and", new { field, value = Value(field) })}",
        TestContext.Current.CancellationToken);
      Assert.Equal(matches[field].Id, Assert.Single(await Read<JsonElement[]>(response)).GetProperty("id").GetInt32());
      var invalid = Filters("and", new { field, value = 0 });
      await Status(await client.GetAsync($"/api/guitars?filters={invalid}", TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
      await Status(await client.GetAsync($"/api/brands?filters={Filters("and", new { field, value = Value(field) })}",
        TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    }
    var combined = Filters("or",
      new { field = "backMaterialGradeId", value = grade.Id },
      new { @operator = "and", items = new[] { new { field = "topMaterialId", value = material.Id } } });
    var results = await Read<JsonElement[]>(await client.GetAsync($"/api/guitars?filters={combined}", TestContext.Current.CancellationToken));
    Assert.Equal(new[] { matches["backMaterialGradeId"].Id, matches["topMaterialId"].Id }.Order(),
      results.Select(item => item.GetProperty("id").GetInt32()).Order());
    Assert.Empty(await Read<JsonElement[]>(await client.GetAsync(
      $"/api/guitars?filters={Filters("and", new { field = "backMaterialGradeId", value = int.MaxValue })}",
      TestContext.Current.CancellationToken)));

    int Value(string field) => field.Contains("Construction", StringComparison.Ordinal)
      ? construction.Id : field.Contains("Grade", StringComparison.Ordinal) ? grade.Id : material.Id;
    static string Filters(string operation, params object[] items)
      => Uri.EscapeDataString(JsonSerializer.Serialize(new { @operator = operation, items }));
  }

  [Fact]
  public async Task Guitar_pages_and_details_return_assigned_relationship_names_and_explicit_nulls_without_per_row_queries()
  {
    var brand = new Brand { Name = "Workshop Brand" };
    var luthier = new Luthier { Name = "Independent Builder" };
    Guitar[] guitars =
    [
      new() { Name = "Projection both", Brand = brand, Luthier = luthier },
      new() { Name = "Projection brand", Brand = brand },
      new() { Name = "Projection luthier", Luthier = luthier },
      new() { Name = "Projection neither" }
    ];
    await InDatabase(async db =>
    {
      db.Guitars.AddRange(guitars);
      db.Guitars.Add(new Guitar { Name = "Unrelated", Brand = brand, Luthier = luthier });
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
    });

    var ordered = guitars.OrderByDescending(guitar => guitar.Id).ToArray();
    for (var page = 1; page <= 2; page++)
    {
      reads.Reset();
      var response = await Anonymous.GetAsync(
        $"/api/guitars?name=PROJECTION&page={page}&pageSize=2", TestContext.Current.CancellationToken);
      var items = await Read<JsonElement[]>(response);
      Assert.Equal(2, reads.Count);
      Assert.Equal(2, items.Length);
      for (var index = 0; index < items.Length; index++)
      {
        var expected = ordered[(page - 1) * 2 + index];
        Assert.Equal(expected.Id, items[index].GetProperty("id").GetInt32());
        Assert.Equal(expected.Name, items[index].GetProperty("name").GetString());
        AssertExcerpt(items[index].GetProperty("brand"), expected.Brand?.Id, expected.Brand?.Name);
        AssertExcerpt(items[index].GetProperty("luthier"), expected.Luthier?.Id, expected.Luthier?.Name);
      }
      var pagination = JsonSerializer.Deserialize<JsonElement>(response.Headers.GetValues("Pagination").Single());
      Assert.Equal(page, pagination.GetProperty("currentPage").GetInt32());
      Assert.Equal(2, pagination.GetProperty("itemsPerPage").GetInt32());
      Assert.Equal(4, pagination.GetProperty("totalItems").GetInt32());
      Assert.Equal(2, pagination.GetProperty("totalPages").GetInt32());
    }

    reads.Reset();
    var detail = await Read<JsonElement>(await Anonymous.GetAsync(
      $"/api/guitars/{guitars[0].Id}", TestContext.Current.CancellationToken));
    Assert.Equal(1, reads.Count);
    AssertExcerpt(detail.GetProperty("brand"), brand.Id, brand.Name);
    AssertExcerpt(detail.GetProperty("luthier"), luthier.Id, luthier.Name);

    static void AssertExcerpt(JsonElement excerpt, int? id, string? name)
    {
      if (id == null)
        Assert.Equal(JsonValueKind.Null, excerpt.ValueKind);
      else
      {
        Assert.Equal(id.Value, excerpt.GetProperty("id").GetInt32());
        Assert.Equal(name, excerpt.GetProperty("name").GetString());
      }
    }
  }

  private sealed class ReadCounter : DbCommandInterceptor
  {
    public int Count { get; private set; }
    public void Reset() => Count = 0;
    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
      DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result,
      CancellationToken cancellationToken = default)
    {
      Count++;
      return ValueTask.FromResult(result);
    }
  }

  [Theory]
  [InlineData("guitars")]
  [InlineData("brands")]
  [InlineData("luthiers")]
  public async Task Catalog_queries_search_case_insensitively_page_stably_and_return_counts(string type)
  {
    using var author = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    var ids = new List<int>();
    foreach (var name in new[] { "Alpha model", "Beta model", "Alpha other" })
      ids.Add((await Approve(moderator, type, await Submit(author, type, Content(name)))).GetProperty("id").GetInt32());
    var response = await Anonymous.GetAsync($"/api/{type}?name=ALPHA&page=1&pageSize=1", cancellationToken: TestContext.Current.CancellationToken);
    var first = await Read<JsonElement[]>(response);
    Assert.Equal(ids[2], Assert.Single(first).GetProperty("id").GetInt32());
    var pagination = JsonSerializer.Deserialize<JsonElement>(response.Headers.GetValues("Pagination").Single());
    Assert.Equal(2, pagination.GetProperty("totalItems").GetInt32());
    Assert.Equal(2, pagination.GetProperty("totalPages").GetInt32());
    Assert.Equal(1, pagination.GetProperty("itemsPerPage").GetInt32());
    Assert.Equal(ids[0], Assert.Single(await Read<JsonElement[]>(await Anonymous.GetAsync(
      $"/api/{type}?name=alpha&page=2&pageSize=1", cancellationToken: TestContext.Current.CancellationToken))).GetProperty("id").GetInt32());
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}?name=no-match", cancellationToken: TestContext.Current.CancellationToken)));
    Assert.Empty(await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/{type}?page=2147483647&pageSize=50", cancellationToken: TestContext.Current.CancellationToken)));
    await Status(await Anonymous.GetAsync($"/api/{type}/{int.MaxValue}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await Anonymous.GetAsync($"/api/{type}/{int.MaxValue}/revisions", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
  }

  [Fact]
  public async Task Malformed_paging_is_bad_request_instead_of_server_error()
  {
    var queries = new[] { "page=0", "page=-1", "page=oops", "pageSize=0", "pageSize=51", "page=2147483648" };
    foreach (var type in new[] { "guitars", "brands", "luthiers", "users" })
      foreach (var query in queries)
      {
        using var response = await Anonymous.GetAsync($"/api/{type}?{query}", cancellationToken: TestContext.Current.CancellationToken);
        Assert.True(response.StatusCode == HttpStatusCode.BadRequest,
          $"{type}?{query} returned {(int)response.StatusCode}: {await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken)}");
      }
  }

  [Fact]
  public async Task Combined_histories_project_all_types_scope_private_revisions_and_filter_valid_statuses()
  {
    var registered = await Register();
    using var author = Client(registered.Token);
    using var other = await Member("Other");
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var emptyStatistics = await Read<JsonElement>(await moderator.GetAsync($"/api/users/{registered.Id}/revision-statistics", cancellationToken: TestContext.Current.CancellationToken));
    foreach (var count in new[] { "submitted", "approved", "pending", "rejected" })
      Assert.Equal(0, emptyStatistics.GetProperty(count).GetInt32());
    foreach (var type in new[] { "guitars", "brands", "luthiers" })
    {
      await Approve(moderator, type, await Submit(author, type));
      await Submit(author, type, Content("Pending model"));
      var rejected = await Submit(author, type, Content("Rejected model"));
      await Status(await moderator.PostAsJsonAsync($"/api/revisions/{rejected.GetProperty("id")}/reject",
        new { rowVersion = rejected.GetProperty("rowVersion").GetUInt32() }, cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    }
    await Submit(other, "guitars", Content("Other user's model"));
    var statistics = await Read<JsonElement>(await moderator.GetAsync($"/api/users/{registered.Id}/revision-statistics", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(9, statistics.GetProperty("submitted").GetInt32());
    Assert.Equal(3, statistics.GetProperty("approved").GetInt32());
    Assert.Equal(3, statistics.GetProperty("pending").GetInt32());
    Assert.Equal(3, statistics.GetProperty("rejected").GetInt32());
    Assert.True(statistics.GetProperty("createdAt").GetDateTime() <= DateTime.UtcNow);
    foreach (var reader in new[] { author, other })
      await Status(await reader.GetAsync($"/api/users/{registered.Id}/revision-statistics", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    Assert.True(JsonElement.DeepEquals(statistics, await Read<JsonElement>(await admin.GetAsync(
      $"/api/users/{registered.Id}/revision-statistics", cancellationToken: TestContext.Current.CancellationToken))));
    await Status(await Anonymous.GetAsync($"/api/users/{registered.Id}/revision-statistics", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    var all = await Read<JsonElement[]>(await author.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(9, all.Length);
    Assert.Equal(new[] { "Brand", "Guitar", "Luthier" }, all.Select(r => r.GetProperty("entityType").GetString()).Distinct().Order());
    Assert.All(all, item => Assert.Equal("Author", item.GetProperty("createdBy").GetString()));
    Assert.Equal(all.Select(r => r.GetProperty("id").GetInt32()).OrderDescending(), all.Select(r => r.GetProperty("id").GetInt32()));
    await Status(await other.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    Assert.Equal(9, (await Read<JsonElement[]>(await admin.GetAsync($"/api/users/{registered.Id}/revisions",
      cancellationToken: TestContext.Current.CancellationToken))).Length);
    await Status(await Anonymous.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    Assert.Equal(9, (await Read<JsonElement[]>(await moderator.GetAsync($"/api/users/{registered.Id}/revisions", cancellationToken: TestContext.Current.CancellationToken))).Length);
    var draft = await Read<JsonElement>(await author.PostAsJsonAsync("/api/guitars/create?draft=true",
      Content("Private draft"), cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal("Draft", draft.GetProperty("status").GetString());
    var committed = await Read<JsonElement[]>(await Anonymous.GetAsync($"/api/revisions/committed/{registered.Id}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(3, committed.Length);
    Assert.All(committed, item => Assert.Equal("Committed", item.GetProperty("status").GetString()));
    Assert.Equal(all.Where(item => item.GetProperty("status").GetString() == "Committed").Select(item => item.GetProperty("id").GetInt32()),
      committed.Select(item => item.GetProperty("id").GetInt32()));
    var filtered = await Read<JsonElement[]>(await author.GetAsync($"/api/users/{registered.Id}/revisions?status=Pending,Rejected", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(6, filtered.Length);
    Assert.DoesNotContain(filtered, item => item.GetProperty("status").GetString() == "Committed");
    var queueResponse = await moderator.GetAsync("/api/revisions/pending?entityType=brand&name=pEnDiNg%20MoDeL&pageSize=1", cancellationToken: TestContext.Current.CancellationToken);
    var queue = await Read<JsonElement[]>(queueResponse);
    Assert.Equal("Brand", Assert.Single(queue).GetProperty("entityType").GetString());
    Assert.Equal("Pending model", queue[0].GetProperty("entityName").GetString());
    Assert.Equal(1, JsonDocument.Parse(queueResponse.Headers.GetValues("Pagination").Single()).RootElement.GetProperty("totalItems").GetInt32());
    var namePage = await moderator.GetAsync("/api/revisions/pending?name=pending&page=2&pageSize=1", cancellationToken: TestContext.Current.CancellationToken);
    Assert.Equal("Brand", Assert.Single(await Read<JsonElement[]>(namePage)).GetProperty("entityType").GetString());
    Assert.Equal(3, JsonDocument.Parse(namePage.Headers.GetValues("Pagination").Single()).RootElement.GetProperty("totalItems").GetInt32());
    Assert.Empty(await Read<JsonElement[]>(await moderator.GetAsync("/api/revisions/pending?entityType=Brand&name=missing", cancellationToken: TestContext.Current.CancellationToken)));
    await Status(await moderator.GetAsync($"/api/revisions/pending?name={new string('x', 101)}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    foreach (var invalid in new[] { "999", "NoSuchStatus", "Pending,999" })
      await Status(await author.GetAsync($"/api/users/{registered.Id}/revisions?status={invalid}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Status(await moderator.GetAsync($"/api/revisions/{int.MaxValue}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
  }

  [Fact]
  public async Task Guitar_deletion_detaches_history_and_forbidden_or_missing_deletes_preserve_data()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var initial = await Submit(author, "guitars");
    var id = (await Approve(moderator, "guitars", initial)).GetProperty("id").GetInt32();
    await Status(await Anonymous.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await author.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await Anonymous.GetAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.OK);
    await Status(await admin.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    await Status(await Anonymous.GetAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    var snapshot = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/revisions/{initial.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(JsonValueKind.Null, snapshot.GetProperty("guitarId").ValueKind);
    Assert.Equal("Test model", snapshot.GetProperty("name").GetString());
    await Status(await admin.DeleteAsync($"/api/guitars/{id}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await InDatabase(async db =>
    {
      Assert.Empty(await db.Guitars.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Single(await db.GuitarRevisions.ToListAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(RevisionStatus.Committed, (await db.RevisionMetadatas.SingleAsync(cancellationToken: TestContext.Current.CancellationToken)).Status);
    });
  }

  [Fact]
  public async Task Referenced_luthier_cannot_be_deleted_and_conflict_preserves_catalog_and_history()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    using var moderator = await Member("Reviewer", "Moderator");
    var luthier = await Approve(moderator, "luthiers", await Submit(author, "luthiers"));
    var luthierId = luthier.GetProperty("id").GetInt32();
    var guitar = await Approve(moderator, "guitars", await Submit(author, "guitars", Content(luthierId: luthierId)));
    await Status(await admin.DeleteAsync($"/api/luthiers/{luthierId}", cancellationToken: TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    var stillThere = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitar.GetProperty("id")}", cancellationToken: TestContext.Current.CancellationToken));
    Assert.Equal(luthierId, stillThere.GetProperty("luthier").GetProperty("id").GetInt32());
    await InDatabase(async db =>
    {
      Assert.Equal(1, await db.Luthiers.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(1, await db.Guitars.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
      Assert.Equal(2, await db.RevisionMetadatas.CountAsync(cancellationToken: TestContext.Current.CancellationToken));
    });
  }
}
