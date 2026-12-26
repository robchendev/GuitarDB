using Backend.Common.Interfaces;
using Backend.DTOs;
using Backend.DTOs.Abstract;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Revision;
using Backend.Enums;
using Backend.Interfaces.Services;
using Microsoft.EntityFrameworkCore;
using System.Text.Json;
using System.Text.Json.Nodes;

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

    foreach (var input in await Seed.LoadSeedDataAsync<PickupSeed>("Pickups.json"))
    {
      input.BrandId = brands[input.BrandName].Id;
      await AddBaselineAsync<Pickup, PickupRevision, PickupCreateRevisionDto>(context, services, input);
    }

    await TunerMachineHeadSeed.InitializeAsync(context, services);
    var bodyShapes = await context.GuitarBodyShapes.ToDictionaryAsync(shape => shape.Name, shape => shape.Id);
    var bracingTypes = await context.GuitarBracingTypes.ToDictionaryAsync(type => type.Name, type => type.Id);
    var materials = await context.Materials.ToDictionaryAsync(material => material.Name, material => material.Id);
    var grades = await context.MaterialConstructionGrades.ToDictionaryAsync(grade => grade.Name, grade => grade.Id);
    var pickupIds = await context.Pickups.ToDictionaryAsync(pickup => pickup.Name, pickup => pickup.Id);
    var stringSetIds = await context.StringSets.ToDictionaryAsync(strings => strings.Name, strings => strings.Id);
    var tunerIds = await context.TunerMachineHeads.ToDictionaryAsync(tuner => tuner.Name, tuner => tuner.Id);
    var guitars = new Dictionary<string, Guitar>(StringComparer.Ordinal);
    foreach (var seed in await Seed.LoadSeedDataAsync<JsonObject>("Guitars.json"))
    {
      if (!seed.Remove("GuitarType", out var guitarType))
        throw new InvalidOperationException("Every guitar seed requires a guitar type.");
      seed["guitarType"] = guitarType;
      Resolve(seed, "BrandName", "BrandId", brands.ToDictionary(pair => pair.Key, pair => pair.Value.Id));
      Resolve(seed, "LuthierName", "LuthierId", luthiers.ToDictionary(pair => pair.Key, pair => pair.Value.Id));
      Resolve(seed, "BodyShape", "GuitarBodyShapeId", bodyShapes);
      Resolve(seed, "BracingType", "GuitarBracingTypeId", bracingTypes);
      Resolve(seed, "StringSetName", "StringSetId", stringSetIds);
      Resolve(seed, "TunerMachineHeadName", "TunerMachineHeadId", tunerIds);
      foreach (var part in new[] { "Fingerboard", "Neck", "Top", "Back", "Sides", "Bridge", "Binding", "Saddle", "Nut", "BridgePin", "Body" })
      {
        Resolve(seed, $"{part}Material", $"{part}MaterialId", materials);
        Resolve(seed, $"{part}MaterialConstructionGrade", $"{part}MaterialConstructionGradeId", grades);
      }
      if (seed["Pickups"] is JsonArray installations)
        foreach (var installation in installations)
          Resolve(installation!.AsObject(), "PickupName", "PickupId", pickupIds);
      var input = seed.Deserialize<GuitarCreateRevisionDto>(new JsonSerializerOptions
      {
        PropertyNameCaseInsensitive = true
      }) ?? throw new InvalidOperationException("Invalid guitar seed.");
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

  internal static async Task<TEntity> AddBaselineAsync<TEntity, TRevision, TInput>(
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

  private static void Resolve(JsonObject seed, string reference, string property, IReadOnlyDictionary<string, int> ids)
  {
    if (seed.Remove(reference, out var name))
      seed[property] = name == null ? null : JsonValue.Create(ids[name.GetValue<string>()]);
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

  private sealed class PickupSeed : PickupCreateRevisionDto
  {
    public required string BrandName { get; set; }
  }
}
