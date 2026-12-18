using Backend.Common.Interfaces;
using Backend.DTOs;
using Backend.DTOs.Abstract;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;

namespace Backend.Data.Seed;

internal static class SeedData
{
  public static async Task InitializeAsync(DataContext context, IServiceProvider services, User admin)
  {
    var brands = new Dictionary<string, Brand>(StringComparer.Ordinal);
    foreach (var input in await Seed.LoadSeedDataAsync<BrandCreateRevisionDto>("Brands.json"))
      brands.Add(input.Name, await AddBaselineAsync<Brand, BrandRevision, BrandCreateRevisionDto>(context, services, input));

    var luthiers = new Dictionary<string, Luthier>(StringComparer.Ordinal);
    foreach (var input in await Seed.LoadSeedDataAsync<LuthierCreateRevisionDto>("Luthiers.json"))
      luthiers.Add(input.Name, await AddBaselineAsync<Luthier, LuthierRevision, LuthierCreateRevisionDto>(context, services, input));

    foreach (var input in await Seed.LoadSeedDataAsync<StringSetSeed>("StringSets.json"))
    {
      input.BrandId = brands[input.BrandName].Id;
      await AddBaselineAsync<StringSet, StringSetRevision, StringSetCreateRevisionDto>(context, services, input);
    }

    var acousticType = await context.GuitarTypes.SingleAsync(type => type.Name == "Acoustic");
    var bodyShapes = await context.GuitarBodyShapes.ToDictionaryAsync(shape => shape.Name, shape => shape.Id);
    var bracingTypes = await context.GuitarBracingTypes.ToDictionaryAsync(type => type.Name, type => type.Id);
    var materials = await context.Materials.ToDictionaryAsync(material => material.Name, material => material.Id);
    var grades = await context.MaterialConstructionGrades.ToDictionaryAsync(grade => grade.Name, grade => grade.Id);
    var guitars = new Dictionary<string, Guitar>(StringComparer.Ordinal);
    foreach (var input in await Seed.LoadSeedDataAsync<GuitarSeed>("Guitars.json"))
    {
      input.BrandId = input.BrandName == null ? null : brands[input.BrandName].Id;
      input.LuthierId = input.LuthierName == null ? null : luthiers[input.LuthierName].Id;
      input.GuitarTypeId = acousticType.Id;
      input.GuitarBodyShapeId = input.BodyShape == null ? null : bodyShapes[input.BodyShape];
      input.GuitarBracingTypeId = input.BracingType == null ? null : bracingTypes[input.BracingType];
      input.FingerboardMaterialId = input.FingerboardMaterial == null ? null : materials[input.FingerboardMaterial];
      input.NeckMaterialId = input.NeckMaterial == null ? null : materials[input.NeckMaterial];
      input.TopMaterialId = input.TopMaterial == null ? null : materials[input.TopMaterial];
      input.BackMaterialId = input.BackMaterial == null ? null : materials[input.BackMaterial];
      input.SidesMaterialId = input.SidesMaterial == null ? null : materials[input.SidesMaterial];
      input.BridgeMaterialId = input.BridgeMaterial == null ? null : materials[input.BridgeMaterial];
      input.BindingMaterialId = input.BindingMaterial == null ? null : materials[input.BindingMaterial];
      input.SaddleMaterialId = input.SaddleMaterial == null ? null : materials[input.SaddleMaterial];
      input.NutMaterialId = input.NutMaterial == null ? null : materials[input.NutMaterial];
      input.BridgePinMaterialId = input.BridgePinMaterial == null ? null : materials[input.BridgePinMaterial];
      input.TopMaterialConstructionGradeId = input.TopMaterialConstructionGrade == null ? null : grades[input.TopMaterialConstructionGrade];
      input.BackMaterialConstructionGradeId = input.BackMaterialConstructionGrade == null ? null : grades[input.BackMaterialConstructionGrade];
      input.SidesMaterialConstructionGradeId = input.SidesMaterialConstructionGrade == null ? null : grades[input.SidesMaterialConstructionGrade];
      guitars.Add(input.Name, await AddBaselineAsync<Guitar, GuitarRevision, GuitarCreateRevisionDto>(context, services, input));
    }

    foreach (var input in await Seed.LoadSeedDataAsync<GuitaristSeed>("Guitarists.json"))
    {
      input.Guitars = input.GuitarNames.Select(name => new GuitaristGuitarInput { GuitarId = guitars[name].Id }).ToList();
      input.Luthiers = input.LuthierNames.Select(name => new GuitaristLuthierInput { LuthierId = luthiers[name].Id }).ToList();
      await AddBaselineAsync<Guitarist, GuitaristRevision, GuitaristCreateRevisionDto>(context, services, input);
    }

    context.ForumThreads.Add(new ForumThread
    {
      Title = "Hello world!",
      Boards = ["general"],
      Posts = [new ForumPost { Number = 1, Author = admin, Body = "Hello world!" }]
    });
    await context.SaveChangesAsync();
  }

  private static async Task<TEntity> AddBaselineAsync<TEntity, TRevision, TInput>(
    DataContext context, IServiceProvider services, TInput input)
    where TEntity : class, IRevisableEntity
    where TRevision : class, IRevisionEntity
    where TInput : BaseRevisionDto
  {
    var content = services.GetRequiredService<IRevisionContent<TEntity, TRevision, TInput>>();
    if (await content.ValidateAsync(input, null) is { } error)
      throw new InvalidOperationException($"{content.EntityType} seed rejected: {error}");

    // Like reference seeds, imports start with an authorless committed baseline.
    var metadata = new RevisionMetadata { Status = RevisionStatus.Committed, Version = 1, Comment = input.Comment };
    context.RevisionMetadatas.Add(metadata);
    await context.SaveChangesAsync();
    var snapshot = content.CreateSnapshot(metadata.Id, null, input);
    snapshot.RevisionMetadata = metadata;
    if (await content.ValidateCommitAsync(snapshot) is { } commitError)
      throw new InvalidOperationException($"{content.EntityType} seed rejected: {commitError}");
    var entity = content.CreateEntity(snapshot);
    content.Link(snapshot, entity);
    context.Add(entity);
    context.Add(snapshot);
    await context.SaveChangesAsync();
    return entity;
  }

  private sealed class GuitarSeed : GuitarCreateRevisionDto
  {
    public string? BrandName { get; set; }
    public string? LuthierName { get; set; }
    public string? BodyShape { get; set; }
    public string? BracingType { get; set; }
    public string? FingerboardMaterial { get; set; }
    public string? NeckMaterial { get; set; }
    public string? TopMaterial { get; set; }
    public string? BackMaterial { get; set; }
    public string? SidesMaterial { get; set; }
    public string? BridgeMaterial { get; set; }
    public string? BindingMaterial { get; set; }
    public string? SaddleMaterial { get; set; }
    public string? NutMaterial { get; set; }
    public string? BridgePinMaterial { get; set; }
    public string? TopMaterialConstructionGrade { get; set; }
    public string? BackMaterialConstructionGrade { get; set; }
    public string? SidesMaterialConstructionGrade { get; set; }
  }

  private sealed class GuitaristSeed : GuitaristCreateRevisionDto
  {
    public string[] GuitarNames { get; set; } = [];
    public string[] LuthierNames { get; set; } = [];
  }

  private sealed class StringSetSeed : StringSetCreateRevisionDto
  {
    public required string BrandName { get; set; }
  }
}
