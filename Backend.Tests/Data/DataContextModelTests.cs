using Backend.Data;
using Backend.Entities;
using Backend.Entities.Abstract;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Migrations;

namespace Backend.Tests.Data;

public class DataContextModelTests
{
  internal static DataContext CreateContext()
  {
    var options = new DbContextOptionsBuilder<DataContext>()
      .UseNpgsql("Host=localhost;Database=guitardb_model_tests;Username=model_test")
      .UseSnakeCaseNamingConvention()
      .Options;

    return new DataContext(options);
  }

  [Theory]
  [InlineData(typeof(Guitar), "Guitars")]
  [InlineData(typeof(Brand), "Brands")]
  [InlineData(typeof(Luthier), "Luthiers")]
  [InlineData(typeof(GuitarRevision), null)]
  [InlineData(typeof(BrandRevision), null)]
  [InlineData(typeof(LuthierRevision), null)]
  public void CountryReferencesUseExistingForeignKeysAndLiveInverses(Type dependent, string? inverse)
  {
    using var context = CreateContext();
    var foreignKey = GetForeignKey(context, dependent, "CountryId");

    Assert.Equal(typeof(Country), foreignKey.PrincipalEntityType.ClrType);
    Assert.Equal(typeof(string), foreignKey.Properties.Single().ClrType);
    Assert.Equal("Country", foreignKey.DependentToPrincipal?.Name);
    Assert.Equal(inverse, foreignKey.PrincipalToDependent?.Name);
    Assert.False(foreignKey.IsRequired);
    Assert.False(foreignKey.IsUnique);
    Assert.Equal(DeleteBehavior.ClientSetNull, foreignKey.DeleteBehavior);
  }

  [Fact]
  public void RepairedCollectionNavigationsFixUpTrackedRelationships()
  {
    using var context = CreateContext();
    var country = new Country { Id = "us", Name = "United States" };
    var brand = new Brand { Id = 1, Name = "Brand", CountryId = country.Id };
    var luthier = new Luthier { Id = 1, Name = "Luthier", CountryId = country.Id };
    var guitar = new Guitar
    {
      Id = 2, Name = "Guitar", LuthierId = luthier.Id, BrandId = brand.Id, CountryId = country.Id
    };
    var vote = new SoundProfileVote { Id = 3, GuitarId = guitar.Id };

    context.AttachRange(country, brand, luthier, guitar, vote);

    Assert.Contains(brand, country.Brands);
    Assert.Contains(luthier, country.Luthiers);
    Assert.Contains(guitar, country.Guitars);
    Assert.Contains(guitar, brand.Guitars);
    Assert.Same(luthier, guitar.Luthier);
    Assert.Contains(guitar, luthier.Guitars);
    Assert.Same(guitar, vote.Guitar);
    Assert.Contains(vote, guitar.SoundProfileVotes);
    Assert.Equal(nameof(Luthier.Guitars),
      GetForeignKey(context, typeof(Guitar), "LuthierId").PrincipalToDependent?.Name);
    Assert.Equal(nameof(Guitar.SoundProfileVotes),
      GetForeignKey(context, typeof(SoundProfileVote), "GuitarId").PrincipalToDependent?.Name);
  }

  [Fact]
  public void BrandSharesPropertiesWhileKeepingItsOwnKeyAndTable()
  {
    using var context = CreateContext();
    Assert.IsAssignableFrom<BaseBrandEntity>(new Brand());

    var brand = context.Model.FindEntityType(typeof(Brand))!;
    Assert.Equal("brands", brand.GetTableName());
    Assert.Equal(nameof(Brand.Id), brand.FindPrimaryKey()!.Properties.Single().Name);
    Assert.Null(brand.BaseType);
    Assert.Equal("brand_revisions", context.Model.FindEntityType(typeof(BrandRevision))!.GetTableName());
    Assert.Equal(nameof(Brand.Revisions), brand.FindNavigation(nameof(Brand.Revisions))?.Name);
    Assert.Equal(nameof(Brand.Guitars), brand.FindNavigation(nameof(Brand.Guitars))?.Name);
  }

  [Fact]
  public void LiveAndRevisionCatalogRelationshipsKeepTheirExistingPolicies()
  {
    using var context = CreateContext();
    var lookups = new (string Name, Type Principal)[]
    {
      ("GuitarType", typeof(GuitarType)),
      ("GuitarBodyShape", typeof(GuitarBodyShape)),
      ("GuitarBracingType", typeof(GuitarBracingType)),
      ("FingerboardMaterial", typeof(Material)),
      ("FingerboardMaterialConstruction", typeof(MaterialConstruction)),
      ("FingerboardMaterialGrade", typeof(MaterialGrade)),
      ("NeckMaterial", typeof(Material)),
      ("NeckMaterialConstruction", typeof(MaterialConstruction)),
      ("NeckMaterialGrade", typeof(MaterialGrade)),
      ("TopMaterial", typeof(Material)),
      ("TopMaterialConstruction", typeof(MaterialConstruction)),
      ("TopMaterialGrade", typeof(MaterialGrade)),
      ("BackMaterial", typeof(Material)),
      ("BackMaterialConstruction", typeof(MaterialConstruction)),
      ("BackMaterialGrade", typeof(MaterialGrade)),
      ("SidesMaterial", typeof(Material)),
      ("SidesMaterialConstruction", typeof(MaterialConstruction)),
      ("SidesMaterialGrade", typeof(MaterialGrade)),
      ("BridgeMaterial", typeof(Material)),
      ("BridgeMaterialConstruction", typeof(MaterialConstruction)),
      ("BridgeMaterialGrade", typeof(MaterialGrade)),
      ("BindingMaterial", typeof(Material)),
      ("SaddleMaterial", typeof(Material)),
      ("NutMaterial", typeof(Material)),
      ("BridgePinMaterial", typeof(Material)),
    };

    foreach (var dependent in new[] { typeof(Guitar), typeof(GuitarRevision) })
    {
      foreach (var (name, principal) in lookups)
      {
        var foreignKey = GetForeignKey(context, dependent, name + "Id");
        Assert.Equal(principal, foreignKey.PrincipalEntityType.ClrType);
        Assert.Equal(name, foreignKey.DependentToPrincipal?.Name);
        Assert.Equal(typeof(int?), foreignKey.Properties.Single().ClrType);
        Assert.False(foreignKey.IsRequired);
        Assert.Equal(DeleteBehavior.ClientSetNull, foreignKey.DeleteBehavior);
        var liveLookup = dependent == typeof(Guitar) &&
          principal != typeof(Material) && principal != typeof(MaterialConstruction) && principal != typeof(MaterialGrade);
        Assert.Equal(liveLookup ? "Guitars" : null, foreignKey.PrincipalToDependent?.Name);
      }

      Assert.Equal(DeleteBehavior.ClientSetNull, GetForeignKey(context, dependent, "BrandId").DeleteBehavior);
      Assert.Equal(dependent == typeof(Guitar) ? "Guitars" : null,
        GetForeignKey(context, dependent, "BrandId").PrincipalToDependent?.Name);
      Assert.Equal(dependent == typeof(Guitar) ? DeleteBehavior.Restrict : DeleteBehavior.ClientSetNull,
        GetForeignKey(context, dependent, "LuthierId").DeleteBehavior);
    }

    Assert.Equal(28, context.Model.FindEntityType(typeof(Guitar))!.GetForeignKeys().Count());
    Assert.Equal(30, context.Model.FindEntityType(typeof(GuitarRevision))!.GetForeignKeys().Count());
  }

  [Theory]
  [InlineData(typeof(GuitarRevision), typeof(Guitar), "GuitarId", "GuitarRevision")]
  [InlineData(typeof(BrandRevision), typeof(Brand), "BrandId", "BrandRevision")]
  [InlineData(typeof(LuthierRevision), typeof(Luthier), "LuthierId", "LuthierRevision")]
  public void RevisionHistoryAndSharedMetadataKeepTheirCardinality(
    Type revision, Type liveEntity, string entityId, string metadataInverse)
  {
    using var context = CreateContext();
    var history = GetForeignKey(context, revision, entityId);
    Assert.Equal(liveEntity, history.PrincipalEntityType.ClrType);
    Assert.Equal("Revisions", history.PrincipalToDependent?.Name);
    Assert.False(history.IsRequired);
    Assert.False(history.IsUnique);
    Assert.Equal(DeleteBehavior.SetNull, history.DeleteBehavior);

    var metadata = GetForeignKey(context, revision, "Id");
    Assert.Equal(typeof(RevisionMetadata), metadata.PrincipalEntityType.ClrType);
    Assert.Equal(metadataInverse, metadata.PrincipalToDependent?.Name);
    Assert.True(metadata.IsRequired);
    Assert.True(metadata.IsUnique);
    Assert.Equal(DeleteBehavior.Cascade, metadata.DeleteBehavior);
  }

  [Fact]
  public void AuditReferencesAndVotesKeepExistingDeleteBehavior()
  {
    using var context = CreateContext();
    foreach (var dependent in new[] { typeof(RevisionMetadata), typeof(SoundProfileVote) })
    {
      foreach (var property in new[] { "CreatedById", "UpdatedById" })
      {
        var foreignKey = GetForeignKey(context, dependent, property);
        Assert.Equal(typeof(User), foreignKey.PrincipalEntityType.ClrType);
        Assert.False(foreignKey.IsRequired);
        Assert.Equal(DeleteBehavior.SetNull, foreignKey.DeleteBehavior);
      }
    }

    Assert.Equal(DeleteBehavior.SetNull,
      GetForeignKey(context, typeof(RevisionMetadata), "ParentRevisionId").DeleteBehavior);
    Assert.Equal(DeleteBehavior.SetNull, GetForeignKey(context, typeof(User), "UpdatedById").DeleteBehavior);
    var vote = GetForeignKey(context, typeof(SoundProfileVote), "GuitarId");
    Assert.True(vote.IsRequired);
    Assert.Equal(DeleteBehavior.Cascade, vote.DeleteBehavior);
    Assert.True(context.Model.FindEntityType(typeof(RevisionMetadata))!.FindProperty("RowVersion")!.IsConcurrencyToken);
  }

  [Fact]
  public void RelationalSchemaMatchesTheExistingMigration()
  {
    using var context = CreateContext();
    var snapshot = context.GetService<IModelRuntimeInitializer>()
      .Initialize(context.GetService<IMigrationsAssembly>().ModelSnapshot!.Model, designTime: true);
    var current = context.GetService<IDesignTimeModel>().Model;
    var changes = context.GetService<IMigrationsModelDiffer>()
      .GetDifferences(snapshot.GetRelationalModel(), current.GetRelationalModel());

    Assert.Empty(changes);
  }

  [Fact]
  public void ExistingPropertyLimitsArePreservedUntilSchemaPolicyIsAgreed()
  {
    using var context = CreateContext();
    foreach (var type in new[] { typeof(Guitar), typeof(GuitarRevision), typeof(Brand), typeof(Luthier) })
    {
      var entity = context.Model.FindEntityType(type)!;
      Assert.False(entity.FindProperty("Name")!.IsNullable);
      Assert.Equal(100, entity.FindProperty("Name")!.GetMaxLength());
      Assert.Equal(2000, entity.FindProperty("Description")!.GetMaxLength());
    }

    foreach (var type in new[] { typeof(BrandRevision), typeof(LuthierRevision) })
    {
      var entity = context.Model.FindEntityType(type)!;
      Assert.False(entity.FindProperty("Name")!.IsNullable);
      Assert.Equal("text", entity.FindProperty("Name")!.GetColumnType());
      Assert.Equal("text", entity.FindProperty("Description")!.GetColumnType());
    }

    Assert.Equal("text", context.Model.FindEntityType(typeof(Country))!.FindProperty("Id")!.GetColumnType());
  }

  private static IForeignKey GetForeignKey(DataContext context, Type dependent, string property)
  {
    return Assert.Single(context.Model.FindEntityType(dependent)!.GetForeignKeys(),
      foreignKey => foreignKey.Properties.Count == 1 && foreignKey.Properties[0].Name == property);
  }
}
