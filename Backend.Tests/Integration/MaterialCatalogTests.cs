using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;

namespace Backend.Tests.Integration;

public sealed class MaterialCatalogTests : ApiTest
{
  private readonly WriteBarrier barrier = new();
  protected override void ConfigureServices(IServiceCollection services)
    => services.AddDbContext<DataContext>(options => options.AddInterceptors(barrier));

  [Fact]
  public async Task Only_admins_can_delete_unused_materials_and_the_options_API_reflects_deletion()
  {
    using var normal = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    using var admin = await Member("Administrator", "Admin");
    var materialId = await CreateMaterial(admin, "Unused material");
    var path = $"/api/materials/{materialId}";
    await Status(await Anonymous.DeleteAsync(path, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await normal.DeleteAsync(path, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.DeleteAsync(path, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await admin.DeleteAsync(path, TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    await Status(await admin.DeleteAsync(path, TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    var options = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync("/api/guitars/specifications", TestContext.Current.CancellationToken));
    Assert.Empty(options.GetProperty("materials").EnumerateArray());
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Deletion_rejects_every_material_reference_without_clearing_guitars_or_snapshots(bool revision)
  {
    using var admin = await Member("Administrator", "Admin");
    foreach (var property in new[] {
      "FingerboardMaterialId", "NeckMaterialId", "TopMaterialId", "BackMaterialId", "SidesMaterialId",
      "BridgeMaterialId", "BindingMaterialId", "SaddleMaterialId", "NutMaterialId", "BridgePinMaterialId"
    })
    {
      var materialId = await CreateMaterial(admin, property);
      await InDatabase(async db =>
      {
        BaseGuitarEntity entity;
        if (revision)
        {
          var metadata = new RevisionMetadata { Comment = "Initial proposal" };
          db.RevisionMetadatas.Add(metadata);
          await db.SaveChangesAsync(TestContext.Current.CancellationToken);
          entity = new GuitarRevision(metadata.Id) { Name = property };
        }
        else entity = new Guitar { Name = property };
        db.Add(entity);
        db.Entry(entity).Property(property).CurrentValue = materialId;
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      });
      var response = await admin.DeleteAsync($"/api/materials/{materialId}", TestContext.Current.CancellationToken);
      await Status(response, HttpStatusCode.Conflict);
      Assert.Contains("referenced by a guitar or revision", await response.Content.ReadAsStringAsync(TestContext.Current.CancellationToken));
      await InDatabase(async db =>
      {
        Assert.True(await db.Materials.AnyAsync(m => m.Id == materialId, TestContext.Current.CancellationToken));
        var query = revision
          ? db.GuitarRevisions.Where(g => g.Name == property).Select(g => EF.Property<int?>(g, property))
          : db.Guitars.Where(g => g.Name == property).Select(g => EF.Property<int?>(g, property));
        Assert.Equal(materialId, await query.SingleAsync(TestContext.Current.CancellationToken));
      });
    }
  }

  [Theory]
  [InlineData("materialConstructions")]
  [InlineData("materialGrades")]
  public async Task Add_and_rename_require_administration_and_preserve_IDs_and_catalog_options(string type)
  {
    using var normal = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    using var admin = await Member("Administrator", "Admin");
    var path = $"/api/materialcatalog/{type}";
    await Status(await Anonymous.PostAsJsonAsync(path, new { name = "Purpleheart" }, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await normal.PostAsJsonAsync(path, new { name = "Purpleheart" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.PostAsJsonAsync(path, new { name = "Purpleheart" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    var created = await Read<CatalogExcerptDto>(await admin.PostAsJsonAsync(path,
      new { name = "  Purpleheart  " }, TestContext.Current.CancellationToken), HttpStatusCode.Created);
    Assert.Equal("Purpleheart", created.Name);
    await Status(await Anonymous.PutAsJsonAsync($"{path}/{created.Id}", new { name = "Other" }, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    await Status(await normal.PutAsJsonAsync($"{path}/{created.Id}", new { name = "Other" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    await Status(await moderator.PutAsJsonAsync($"{path}/{created.Id}", new { name = "Other" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    var renamed = await Read<CatalogExcerptDto>(await admin.PutAsJsonAsync($"{path}/{created.Id}",
      new { name = "  Corrected name  " }, TestContext.Current.CancellationToken));
    Assert.Equal(created.Id, renamed.Id);
    Assert.Equal("Corrected name", renamed.Name);
    var options = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync("/api/guitars/specifications", TestContext.Current.CancellationToken));
    var entry = Assert.Single(options.GetProperty(type).EnumerateArray());
    Assert.Equal(created.Id, entry.GetProperty("id").GetInt32());
    Assert.Equal("Corrected name", entry.GetProperty("name").GetString());
    await InDatabase(async db => Assert.Empty(await db.RevisionMetadatas.ToListAsync(TestContext.Current.CancellationToken)));
  }

  [Theory]
  [InlineData("materialConstructions")]
  [InlineData("materialGrades")]
  public async Task Names_are_validated_and_duplicates_are_trimmed_case_insensitive_and_scoped(string type)
  {
    using var admin = await Member("Administrator", "Admin");
    var path = $"/api/materialcatalog/{type}";
    foreach (var name in new[] { "", "  ", new string('x', 101), "Bad\u0001name" })
      await Status(await admin.PostAsJsonAsync(path, new { name }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var created = await Read<CatalogExcerptDto>(await admin.PostAsJsonAsync(path, new { name = "Master" },
      TestContext.Current.CancellationToken), HttpStatusCode.Created);
    await Status(await admin.PostAsJsonAsync(path, new { name = "  mAsTeR " }, TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Read<CatalogExcerptDto>(await admin.PutAsJsonAsync($"{path}/{created.Id}",
      new { name = " master " }, TestContext.Current.CancellationToken));
    var second = await Read<CatalogExcerptDto>(await admin.PostAsJsonAsync(path, new { name = "Other" },
      TestContext.Current.CancellationToken), HttpStatusCode.Created);
    await Status(await admin.PutAsJsonAsync($"{path}/{second.Id}",
      new { name = " MASTER " }, TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    var otherType = type == "materialConstructions" ? "materialGrades" : "materialConstructions";
    await Read<CatalogExcerptDto>(await admin.PostAsJsonAsync($"/api/materialcatalog/{otherType}",
      new { name = "Master" }, TestContext.Current.CancellationToken), HttpStatusCode.Created);
    await Status(await admin.PutAsJsonAsync($"{path}/999999", new { name = "Missing" }, TestContext.Current.CancellationToken), HttpStatusCode.NotFound);
    await Status(await admin.PostAsJsonAsync("/api/materialcatalog/countries", new { name = "Unsupported" }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
  }

  [Theory]
  [InlineData("materialConstructions", false)]
  [InlineData("materialGrades", false)]
  [InlineData("materialConstructions", true)]
  [InlineData("materialGrades", true)]
  public async Task Concurrent_adds_or_renames_cannot_commit_duplicate_normalized_names(string type, bool rename)
  {
    using var admin = await Member("Administrator", "Admin");
    var path = $"/api/materialcatalog/{type}";
    var firstId = 0;
    var secondId = 0;
    if (rename)
    {
      firstId = (await Read<CatalogExcerptDto>(await admin.PostAsJsonAsync(path,
        new { name = "First" }, TestContext.Current.CancellationToken), HttpStatusCode.Created)).Id;
      secondId = (await Read<CatalogExcerptDto>(await admin.PostAsJsonAsync(path,
        new { name = "Second" }, TestContext.Current.CancellationToken), HttpStatusCode.Created)).Id;
    }
    barrier.Enable(rename);
    var first = rename
      ? admin.PutAsJsonAsync($"{path}/{firstId}", new { name = "New name" }, TestContext.Current.CancellationToken)
      : admin.PostAsJsonAsync(path, new { name = "New name" }, TestContext.Current.CancellationToken);
    var second = rename
      ? admin.PutAsJsonAsync($"{path}/{secondId}", new { name = " NEW NAME " }, TestContext.Current.CancellationToken)
      : admin.PostAsJsonAsync(path, new { name = " NEW NAME " }, TestContext.Current.CancellationToken);
    var responses = await Task.WhenAll(first, second).WaitAsync(TimeSpan.FromSeconds(30), TestContext.Current.CancellationToken);
    Assert.Single(responses, response => response.StatusCode == (rename ? HttpStatusCode.OK : HttpStatusCode.Created));
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
    Assert.NotEmpty(Factory.Logs.Exceptions);
    var options = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync("/api/guitars/specifications", TestContext.Current.CancellationToken));
    Assert.Single(options.GetProperty(type).EnumerateArray(), entry =>
      string.Equals(entry.GetProperty("name").GetString(), "New name", StringComparison.OrdinalIgnoreCase));
  }

  [Fact]
  public async Task Renaming_a_material_updates_live_and_historical_names_without_changing_revision_references()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    var materialId = await CreateMaterial(admin, "Original material");
    var snapshot = await Submit(author, "guitars", new { name = "Material guitar", comment = "Initial proposal", topMaterialId = materialId });
    var guitarId = (await ReadEntity(admin, "guitars", snapshot)).GetProperty("id").GetInt32();
    await Submit(admin, "materials", new { name = "Correct material", comment = "Correct the name" }, materialId);
    var current = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", TestContext.Current.CancellationToken));
    var historical = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync(
      $"/api/guitars/revisions/{snapshot.GetProperty("id")}", TestContext.Current.CancellationToken));
    foreach (var record in new[] { current, historical })
    {
      Assert.Equal(materialId, record.GetProperty("topMaterial").GetProperty("id").GetInt32());
      Assert.Equal("Correct material", record.GetProperty("topMaterial").GetProperty("name").GetString());
    }
    await InDatabase(async db =>
    {
      Assert.Equal(materialId, (await db.Guitars.SingleAsync(TestContext.Current.CancellationToken)).TopMaterialId);
      Assert.Equal(materialId, (await db.GuitarRevisions.SingleAsync(TestContext.Current.CancellationToken)).TopMaterialId);
      Assert.Equal(2, await db.MaterialRevisions.CountAsync(TestContext.Current.CancellationToken));
    });
  }

  private static async Task<int> CreateMaterial(HttpClient author, string name)
    => (await Submit(author, "materials", new { name, comment = "Initial material" })).GetProperty("materialId").GetInt32();

  private sealed class WriteBarrier : DbCommandInterceptor
  {
    private readonly TaskCompletionSource release = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private int arrivals;
    private volatile bool enabled;
    private bool rename;
    public void Enable(bool isRename) { rename = isRename; enabled = true; }

    private async Task Wait(DbCommand command, CancellationToken cancellationToken)
    {
      if (!enabled || !command.CommandText.StartsWith(rename ? "UPDATE material" : "INSERT INTO material", StringComparison.Ordinal))
        return;
      if (Interlocked.Increment(ref arrivals) == 2)
      {
        enabled = false;
        release.TrySetResult();
      }
      await release.Task.WaitAsync(TimeSpan.FromSeconds(20), cancellationToken);
    }

    public override async ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
      DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result, CancellationToken cancellationToken = default)
    { await Wait(command, cancellationToken); return result; }

    public override async ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
      DbCommand command, CommandEventData eventData, InterceptionResult<int> result, CancellationToken cancellationToken = default)
    { await Wait(command, cancellationToken); return result; }
  }
}
