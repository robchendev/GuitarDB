using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Entities;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class GuitarSpecificationLookupTests : ApiTest
{
  [Theory]
  [InlineData("guitar-body-shapes")]
  [InlineData("guitar-bracing-types")]
  public async Task Only_admins_can_create_rename_and_delete_lookup_values(string resource)
  {
    using var member = await Member();
    using var moderator = await Member("Reviewer", "Moderator");
    using var admin = await Member("Administrator", "Admin");
    var path = "/api/" + resource;
    await Status(await Anonymous.PostAsJsonAsync(path, new { name = "New value" }, TestContext.Current.CancellationToken), HttpStatusCode.Unauthorized);
    foreach (var denied in new[] { member, moderator })
      await Status(await denied.PostAsJsonAsync(path, new { name = "New value" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    var created = await Create(admin, resource, "  New value  ");
    var id = created.GetProperty("id").GetInt32();
    Assert.Equal("New value", created.GetProperty("name").GetString());
    foreach (var denied in new[] { member, moderator })
    {
      await Status(await denied.PutAsJsonAsync($"{path}/{id}", new { name = "Changed value" }, TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
      await Status(await denied.DeleteAsync($"{path}/{id}", TestContext.Current.CancellationToken), HttpStatusCode.Forbidden);
    }
    var renamed = await Read<JsonElement>(await admin.PutAsJsonAsync($"{path}/{id}", new { name = "Changed value" }, TestContext.Current.CancellationToken));
    Assert.Equal(id, renamed.GetProperty("id").GetInt32());
    Assert.Equal("Changed value", renamed.GetProperty("name").GetString());
    var values = await Read<JsonElement>(await Anonymous.GetAsync(path, TestContext.Current.CancellationToken));
    Assert.Equal("Changed value", Assert.Single(values.EnumerateArray()).GetProperty("name").GetString());
    await Status(await admin.DeleteAsync($"{path}/{id}", TestContext.Current.CancellationToken), HttpStatusCode.NoContent);
    Assert.Empty((await Read<JsonElement>(await Anonymous.GetAsync(path, TestContext.Current.CancellationToken))).EnumerateArray());
  }

  [Theory]
  [InlineData("guitar-body-shapes")]
  [InlineData("guitar-bracing-types")]
  public async Task Names_are_required_and_duplicate_create_or_rename_preserves_existing_values(string resource)
  {
    using var admin = await Member("Administrator", "Admin");
    var path = "/api/" + resource;
    foreach (var name in new[] { "", "  ", new string('x', 101) })
      await Status(await admin.PostAsJsonAsync(path, new { name }, TestContext.Current.CancellationToken), HttpStatusCode.BadRequest);
    await Create(admin, resource, "First");
    var second = await Create(admin, resource, "Second");
    await Status(await admin.PostAsJsonAsync(path, new { name = " FIRST " }, TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    await Status(await admin.PutAsJsonAsync($"{path}/{second.GetProperty("id")}", new { name = " first " }, TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
    var values = await Read<JsonElement>(await Anonymous.GetAsync(path, TestContext.Current.CancellationToken));
    Assert.Equal(new[] { "First", "Second" }, values.EnumerateArray().Select(value => value.GetProperty("name").GetString()));
  }

  [Theory]
  [InlineData("guitar-body-shapes", GuitarType.Acoustic)]
  [InlineData("guitar-body-shapes", GuitarType.Classical)]
  [InlineData("guitar-body-shapes", GuitarType.SolidBodyElectric)]
  [InlineData("guitar-body-shapes", GuitarType.HollowOrSemiHollowElectric)]
  [InlineData("guitar-bracing-types", GuitarType.Acoustic)]
  [InlineData("guitar-bracing-types", GuitarType.Classical)]
  [InlineData("guitar-bracing-types", GuitarType.HollowOrSemiHollowElectric)]
  public async Task Deletion_preserves_live_draft_and_historical_references_for_each_applicable_family(string resource, GuitarType family)
  {
    using var admin = await Member("Administrator", "Admin");
    foreach (var owner in new[] { "live", "draft", "historical" })
    {
      var id = (await Create(admin, resource, $"{family}-{owner}")).GetProperty("id").GetInt32();
      await AddReference(resource, id, family, owner);
      await Status(await admin.DeleteAsync($"/api/{resource}/{id}", TestContext.Current.CancellationToken), HttpStatusCode.Conflict);
      var values = await Read<JsonElement>(await Anonymous.GetAsync($"/api/{resource}", TestContext.Current.CancellationToken));
      Assert.Contains(values.EnumerateArray(), value => value.GetProperty("id").GetInt32() == id);
      await InDatabase(async db =>
      {
        if (owner == "live")
        {
          var guitar = await db.Guitars.SingleAsync(guitar => guitar.Name == $"{resource}-{family}-{owner}", TestContext.Current.CancellationToken);
          Assert.Equal(id, resource == "guitar-body-shapes" ? guitar.GuitarBodyShapeId : guitar.GuitarBracingTypeId);
        }
        else
        {
          var revision = await db.GuitarRevisions.SingleAsync(revision => revision.Name == $"{resource}-{family}-{owner}", TestContext.Current.CancellationToken);
          Assert.Equal(id, resource == "guitar-body-shapes" ? revision.GuitarBodyShapeId : ((IResonantGuitarSpecifications)revision).GuitarBracingTypeId);
        }
      });
    }
  }

  [Theory]
  [InlineData("guitar-body-shapes")]
  [InlineData("guitar-bracing-types")]
  public async Task Other_publishes_through_guitar_revisions_and_admin_renames_preserve_both_reference_IDs(string resource)
  {
    using var admin = await Member("Administrator", "Admin");
    var id = (await Create(admin, resource, "Other")).GetProperty("id").GetInt32();
    var input = new Dictionary<string, object>
    {
      ["guitarType"] = GuitarType.Acoustic,
      ["name"] = "Other guitar",
      ["comment"] = "Initial guitar",
      [resource == "guitar-body-shapes" ? "guitarBodyShapeId" : "guitarBracingTypeId"] = id
    };
    var snapshot = await Submit(admin, "guitars", input);
    var guitarId = snapshot.GetProperty("guitarId").GetInt32();
    var field = resource == "guitar-body-shapes" ? "guitarBodyShape" : "guitarBracingType";
    Assert.Equal("Other", snapshot.GetProperty(field).GetProperty("name").GetString());
    await Read<JsonElement>(await admin.PutAsJsonAsync($"/api/{resource}/{id}", new { name = "Custom definition" }, TestContext.Current.CancellationToken));
    var live = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/{guitarId}", TestContext.Current.CancellationToken));
    var history = await Read<JsonElement>(await Anonymous.GetAsync($"/api/guitars/revisions/{snapshot.GetProperty("id")}", TestContext.Current.CancellationToken));
    foreach (var record in new[] { live, history })
    {
      Assert.Equal(id, record.GetProperty(field).GetProperty("id").GetInt32());
      Assert.Equal("Custom definition", record.GetProperty(field).GetProperty("name").GetString());
    }
  }

  [Theory]
  [InlineData("guitar-body-shapes")]
  [InlineData("guitar-bracing-types")]
  public async Task Database_foreign_keys_reject_deletion_of_a_historical_reference_without_service_checks(string resource)
  {
    using var admin = await Member("Administrator", "Admin");
    var id = (await Create(admin, resource, "Referenced")).GetProperty("id").GetInt32();
    await AddReference(resource, id, GuitarType.Acoustic, "historical");
    await InDatabase(async db =>
    {
      object value = resource == "guitar-body-shapes"
        ? await db.GuitarBodyShapes.SingleAsync(value => value.Id == id, TestContext.Current.CancellationToken)
        : await db.GuitarBracingTypes.SingleAsync(value => value.Id == id, TestContext.Current.CancellationToken);
      db.Remove(value);
      await Assert.ThrowsAsync<DbUpdateException>(() => db.SaveChangesAsync(TestContext.Current.CancellationToken));
    });
  }

  private static async Task<JsonElement> Create(HttpClient admin, string resource, string name)
  {
    var response = await admin.PostAsJsonAsync("/api/" + resource, new { name }, TestContext.Current.CancellationToken);
    return await Read<JsonElement>(response, HttpStatusCode.Created);
  }

  private Task AddReference(string resource, int id, GuitarType family, string owner) => InDatabase(async db =>
  {
    var name = $"{resource}-{family}-{owner}";
    if (owner == "live")
    {
      var guitar = new Guitar
      {
        Name = name,
        GuitarType = family,
        BodyConstruction = family == GuitarType.HollowOrSemiHollowElectric ? GuitarBodyConstruction.Hollow : null
      };
      if (resource == "guitar-body-shapes") guitar.GuitarBodyShapeId = id;
      else guitar.GuitarBracingTypeId = id;
      db.Guitars.Add(guitar);
    }
    else
    {
      var metadata = new RevisionMetadata
      {
        Comment = "Reference",
        Status = owner == "draft" ? RevisionStatus.Draft : RevisionStatus.Committed,
        Version = owner == "draft" ? null : 1
      };
      db.RevisionMetadatas.Add(metadata);
      await db.SaveChangesAsync(TestContext.Current.CancellationToken);
      GuitarRevision revision = family switch
      {
        GuitarType.Acoustic => new AcousticGuitarRevision(metadata.Id),
        GuitarType.Classical => new ClassicalGuitarRevision(metadata.Id),
        GuitarType.SolidBodyElectric => new SolidBodyElectricGuitarRevision(metadata.Id),
        GuitarType.HollowOrSemiHollowElectric => new HollowOrSemiHollowElectricGuitarRevision(metadata.Id),
        _ => throw new ArgumentOutOfRangeException(nameof(family))
      };
      revision.Name = name;
      if (resource == "guitar-body-shapes") revision.GuitarBodyShapeId = id;
      else ((IResonantGuitarSpecifications)revision).GuitarBracingTypeId = id;
      db.GuitarRevisions.Add(revision);
    }
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
  });
}
