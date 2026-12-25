using System.Data.Common;
using System.Net;
using System.Net.Http.Json;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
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
          entity = new AcousticGuitarRevision(metadata.Id) { Name = property };
        }
        else entity = new Guitar { GuitarType = GuitarType.Acoustic, Name = property };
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
          ? db.GuitarRevisions.OfType<AcousticGuitarRevision>().Where(g => g.Name == property).Select(g => EF.Property<int?>(g, property))
          : db.Guitars.Where(g => g.Name == property).Select(g => EF.Property<int?>(g, property));
        Assert.Equal(materialId, await query.SingleAsync(TestContext.Current.CancellationToken));
      });
    }
  }

  [Fact]
  public async Task Construction_grades_publish_as_revisions_and_keep_the_selector_ID()
  {
    using var member = await Member();
    const string resource = "material-construction-grades";
    await Status(await Anonymous.PostAsJsonAsync($"/api/{resource}", new { name = "Solid AAA", comment = "Initial entry" },
      TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    var created = await Submit(member, resource, new { name = "  Solid AAA  ", comment = "Initial entry" });
    var id = created.GetProperty("materialConstructionGradeId").GetInt32();
    Assert.Equal("Solid AAA", created.GetProperty("name").GetString());
    var edited = await Submit(member, resource, new { name = "  Solid AAAA  ", comment = "Correct the grade" }, id);
    Assert.Equal(id, edited.GetProperty("materialConstructionGradeId").GetInt32());
    Assert.Equal(created.GetProperty("id").GetInt32(), edited.GetProperty("parentRevisionId").GetInt32());
    var options = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync("/api/guitars/specifications", TestContext.Current.CancellationToken));
    var entry = Assert.Single(options.GetProperty("materialConstructionGrades").EnumerateArray());
    Assert.Equal(id, entry.GetProperty("id").GetInt32());
    Assert.Equal("Solid AAAA", entry.GetProperty("name").GetString());
  }

  [Fact]
  public async Task Construction_grade_names_are_validated_and_duplicates_are_trimmed_and_case_insensitive()
  {
    using var member = await Member();
    const string path = "/api/material-construction-grades";
    foreach (var name in new[] { "", "  ", new string('x', 101), "Bad\u0001name" })
      await Status(await member.PostAsJsonAsync(path, new { name, comment = "Initial entry" }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    var first = await Submit(member, "material-construction-grades", new { name = "Master", comment = "Initial entry" });
    await Status(await member.PostAsJsonAsync(path, new { name = "  mAsTeR ", comment = "Duplicate" }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Submit(member, "material-construction-grades", new { name = " master ", comment = "Correct the name" },
      first.GetProperty("materialConstructionGradeId").GetInt32());
    await CreateMaterial(member, "Master");
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Concurrent_construction_grade_adds_or_renames_cannot_commit_duplicate_names(bool rename)
  {
    using var member = await Member();
    const string resource = "material-construction-grades";
    const string path = "/api/" + resource;
    var firstId = 0;
    var secondId = 0;
    if (rename)
    {
      firstId = (await Submit(member, resource, new { name = "First", comment = "Initial entry" })).GetProperty("materialConstructionGradeId").GetInt32();
      secondId = (await Submit(member, resource, new { name = "Second", comment = "Initial entry" })).GetProperty("materialConstructionGradeId").GetInt32();
    }
    barrier.Enable(rename);
    var first = member.PostAsJsonAsync(rename ? $"{path}/{firstId}/revisions" : path,
      new { name = "New name", comment = "Commit a new name" }, TestContext.Current.CancellationToken);
    var second = member.PostAsJsonAsync(rename ? $"{path}/{secondId}/revisions" : path,
      new { name = " NEW NAME ", comment = "Commit a new name" }, TestContext.Current.CancellationToken);
    var responses = await Task.WhenAll(first, second).WaitAsync(TimeSpan.FromSeconds(30), TestContext.Current.CancellationToken);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.OK);
    Assert.Single(responses, response => response.StatusCode == HttpStatusCode.Conflict);
    Assert.NotEmpty(Factory.Logs.Exceptions);
    var options = await Read<System.Text.Json.JsonElement>(await Anonymous.GetAsync("/api/guitars/specifications", TestContext.Current.CancellationToken));
    Assert.Single(options.GetProperty("materialConstructionGrades").EnumerateArray(), entry =>
      string.Equals(entry.GetProperty("name").GetString(), "New name", StringComparison.OrdinalIgnoreCase));
  }

  [Fact]
  public async Task Renaming_a_material_updates_live_and_historical_names_without_changing_revision_references()
  {
    using var author = await Member();
    using var admin = await Member("Administrator", "Admin");
    var materialId = await CreateMaterial(admin, "Original material");
    var snapshot = await Submit(author, "guitars", new { guitarType = GuitarType.Acoustic, name = "Material guitar", comment = "Initial proposal", topMaterialId = materialId });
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
      Assert.Equal(materialId, (await db.GuitarRevisions.OfType<AcousticGuitarRevision>().SingleAsync(TestContext.Current.CancellationToken)).TopMaterialId);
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
      if (!enabled || !command.CommandText.Contains(rename ? "UPDATE material_construction_grades " : "INSERT INTO material_construction_grades ", StringComparison.Ordinal))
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
