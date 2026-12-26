using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class MaterialCatalogTests : ApiTest
{
  [Theory]
  [InlineData("materials")]
  [InlineData("material-construction-grades")]
  public async Task Admin_CRUD_normalizes_content_and_protects_write_permissions(string resource)
  {
    using var normal = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    using var admin = await Member("Administrator", "Admin");
    var path = "/api/" + resource;
    await Status(await Anonymous.PostAsJsonAsync(path, new { name = "New definition" }, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    foreach (var denied in new[] { normal, moderator })
      await Status(await denied.PostAsJsonAsync(path, new { name = "New definition" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    var created = await Create(admin, resource, "  New definition  ", "First  paragraph\n\nSecond");
    var id = created.GetProperty("id").GetInt32();
    Assert.Equal("New definition", created.GetProperty("name").GetString());
    Assert.Equal("First paragraph\n\nSecond", created.GetProperty("description").GetString());
    foreach (var denied in new[] { normal, moderator })
    {
      await Status(await denied.PutAsJsonAsync($"{path}/{id}", new { name = "Changed definition" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
      await Status(await denied.DeleteAsync($"{path}/{id}", TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    }
    var renamed = await Read<JsonElement>(await admin.PutAsJsonAsync($"{path}/{id}", new { name = "Changed definition", description = "Changed content" }, TestContext.Current.CancellationToken));
    Assert.Equal(id, renamed.GetProperty("id").GetInt32());
    Assert.Equal("Changed content", renamed.GetProperty("description").GetString());
    await Status(await admin.DeleteAsync($"{path}/{id}", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
  }

  [Theory]
  [InlineData("materials")]
  [InlineData("material-construction-grades")]
  public async Task Duplicate_and_invalid_definition_names_do_not_replace_existing_content(string resource)
  {
    using var admin = await Member("Administrator", "Admin");
    var path = "/api/" + resource;
    foreach (var name in new[] { "", "  ", new string('x', 101) })
      await Status(await admin.PostAsJsonAsync(path, new { name }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Create(admin, resource, "First");
    var second = await Create(admin, resource, "Second");
    await Status(await admin.PostAsJsonAsync(path, new { name = " FIRST " }, TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Status(await admin.PutAsJsonAsync($"{path}/{second.GetProperty("id")}", new { name = " first " }, TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    var rows = await Read<JsonElement>(await Anonymous.GetAsync(path, TestContext.Current.CancellationToken));
    Assert.Equal(new[] { "First", "Second" }, rows.EnumerateArray().Select(row => row.GetProperty("name").GetString()));
  }

  [Theory]
  [InlineData("materials", false)]
  [InlineData("materials", true)]
  [InlineData("material-construction-grades", false)]
  [InlineData("material-construction-grades", true)]
  public async Task Every_guitar_material_field_protects_live_and_historical_references(string resource, bool revision)
  {
    using var admin = await Member("Administrator", "Admin");
    var properties = resource == "materials"
      ? new[] { "FingerboardMaterialId", "NeckMaterialId", "TopMaterialId", "BackMaterialId", "SidesMaterialId", "BridgeMaterialId", "BindingMaterialId", "SaddleMaterialId", "NutMaterialId", "BridgePinMaterialId", "BodyMaterialId" }
      : new[] { "FingerboardMaterialConstructionGradeId", "NeckMaterialConstructionGradeId", "TopMaterialConstructionGradeId", "BackMaterialConstructionGradeId", "SidesMaterialConstructionGradeId", "BridgeMaterialConstructionGradeId" };
    foreach (var property in properties)
    {
      var id = (await Create(admin, resource, property)).GetProperty("id").GetInt32();
      await InDatabase(async db =>
      {
        BaseGuitarEntity content;
        if (revision)
        {
          var metadata = new RevisionMetadata { Comment = "Historical reference", Status = RevisionStatus.Committed, Version = 1 };
          db.RevisionMetadatas.Add(metadata);
          await db.SaveChangesAsync(TestContext.Current.CancellationToken);
          content = property == "BodyMaterialId" ? new SolidBodyElectricGuitarRevision(metadata.Id) : new AcousticGuitarRevision(metadata.Id);
        }
        else content = new Guitar { GuitarType = property == "BodyMaterialId" ? GuitarType.SolidBodyElectric : GuitarType.Acoustic };
        content.Name = property;
        db.Entry(content).Property(property).CurrentValue = id;
        if (resource == "material-construction-grades")
        {
          var material = new Material { Name = $"{property} material" };
          db.Materials.Add(material);
          await db.SaveChangesAsync(TestContext.Current.CancellationToken);
          db.Entry(content).Property(property.Replace("ConstructionGrade", "")).CurrentValue = material.Id;
        }
        db.Add(content);
        await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      });
      await Status(await admin.DeleteAsync($"/api/{resource}/{id}", TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
      await InDatabase(async db =>
      {
        if (!revision)
          Assert.Equal(id, await db.Guitars.Where(guitar => guitar.Name == property).Select(guitar => EF.Property<int?>(guitar, property)).SingleAsync(TestContext.Current.CancellationToken));
        else if (property == "BodyMaterialId")
          Assert.Equal(id, await db.GuitarRevisions.OfType<SolidBodyElectricGuitarRevision>().Where(guitar => guitar.Name == property).Select(guitar => guitar.BodyMaterialId).SingleAsync(TestContext.Current.CancellationToken));
        else
          Assert.Equal(id, await db.GuitarRevisions.OfType<AcousticGuitarRevision>().Where(guitar => guitar.Name == property).Select(guitar => EF.Property<int?>(guitar, property)).SingleAsync(TestContext.Current.CancellationToken));
      });
    }
  }

  [Theory]
  [InlineData("materials")]
  [InlineData("material-construction-grades")]
  public async Task Guitar_publication_and_references_use_admin_maintained_definitions(string resource)
  {
    using var admin = await Member("Administrator", "Admin");
    var id = (await Create(admin, resource, "Original definition")).GetProperty("id").GetInt32();
    var field = resource == "materials" ? "topMaterial" : "topMaterialConstructionGrade";
    var input = new Dictionary<string, object> { ["guitarType"] = GuitarType.Acoustic, ["name"] = "Definition guitar", ["comment"] = "Initial guitar", [field + "Id"] = id };
    if (resource != "materials") input["topMaterialId"] = (await Create(admin, "materials", "Top material")).GetProperty("id").GetInt32();
    var snapshot = await Submit(admin, "guitars", input);
    await Read<JsonElement>(await admin.PutAsJsonAsync($"/api/{resource}/{id}", new { name = "Changed definition" }, TestContext.Current.CancellationToken));
    foreach (var path in new[] { $"/api/guitars/{snapshot.GetProperty("guitarId")}", $"/api/guitars/revisions/{snapshot.GetProperty("id")}" })
    {
      var guitar = await Read<JsonElement>(await Anonymous.GetAsync(path, TestContext.Current.CancellationToken));
      Assert.Equal(id, guitar.GetProperty(field).GetProperty("id").GetInt32());
      Assert.Equal("Changed definition", guitar.GetProperty(field).GetProperty("name").GetString());
    }
  }

  private static async Task<JsonElement> Create(HttpClient admin, string resource, string name, string? description = null)
    => await Read<JsonElement>(await admin.PostAsJsonAsync("/api/" + resource, new { name, description }, TestContext.Current.CancellationToken), HttpStatusCode.Created);
}
