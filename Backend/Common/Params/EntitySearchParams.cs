using System.ComponentModel.DataAnnotations;
using Backend.Common.Interfaces;
using Backend.Data;
using Backend.Entities;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Common.Params;

public abstract class PaginationParams
{
  [Range(1, int.MaxValue)]
  public int Page { get; set; } = 1;

  [Range(1, 50)]
  public int PageSize { get; set; } = 10;
}

public class EntityDirectoryParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public virtual string? Name { get; set; }
}

public abstract class DirectorySearchParams<TEntity> : EntityDirectoryParams, IValidatableObject
  where TEntity : class, IHasId
{
  [ModelBinder(BinderType = typeof(FilterTreeBinder))]
  public FilterGroup? Filters { get; set; }
  internal abstract IReadOnlyDictionary<string, FilterRule> FilterFields { get; }
  internal abstract string DirectoryName { get; }
  internal virtual string OrderBy => "entry.id DESC";
  internal virtual IOrderedQueryable<TEntity> Order(IQueryable<TEntity> query, DataContext context)
    => query.OrderByDescending(entity => entity.Id);

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Filters is not { } group)
      yield break;

    foreach (var condition in group.Conditions())
    {
      if (!FilterFields.TryGetValue(condition.Field, out var rule))
        yield return new ValidationResult($"'{condition.Field}' is not a filter for {DirectoryName}.", [nameof(Filters)]);
      else if (rule.ReadValue(condition.Value) is null)
        yield return new ValidationResult($"Invalid value for the '{condition.Field}' filter.", [nameof(Filters)]);
    }
  }
}

public class GuitarSearchParams : DirectorySearchParams<Guitar>
{
  [AllowedValues("newest", "popularity")]
  public string Sort { get; set; } = "newest";

  internal override string DirectoryName => "guitars";
  internal override string OrderBy => Sort == "popularity"
    ? """
      (SELECT count(*) FROM sound_profile_votes AS vote
        WHERE vote.guitar_id = entry.id AND vote.user_id NOT IN
          (SELECT voter.id FROM "AspNetUsers" AS voter WHERE voter.exclude_votes)) DESC, entry.id DESC
      """
    : base.OrderBy;
  internal override IOrderedQueryable<Guitar> Order(IQueryable<Guitar> query, DataContext context)
    => Sort == "popularity"
      ? query.OrderByDescending(guitar => guitar.SoundProfileVotes.Count(vote =>
          !context.Users.Where(voter => voter.ExcludeVotes).Select(voter => voter.Id).Contains(vote.UserId)))
        .ThenByDescending(guitar => guitar.Id)
      : base.Order(query, context);

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["brandId"] = FilterTreeQuery.ById("brand_id"),
      ["luthierId"] = FilterTreeQuery.ById("luthier_id"),
      ["countryId"] = FilterTreeQuery.ByCountry(),
      ["guitarBodyShapeId"] = FilterTreeQuery.ById("guitar_body_shape_id"),
      ["guitarBracingTypeId"] = FilterTreeQuery.ById("guitar_bracing_type_id"),
      ["topMaterialId"] = FilterTreeQuery.ById("top_material_id"),
      ["topMaterialConstructionGradeId"] = FilterTreeQuery.ById("top_material_construction_grade_id"),
      ["backMaterialId"] = FilterTreeQuery.ById("back_material_id"),
      ["backMaterialConstructionGradeId"] = FilterTreeQuery.ById("back_material_construction_grade_id"),
      ["sidesMaterialId"] = FilterTreeQuery.ById("sides_material_id"),
      ["sidesMaterialConstructionGradeId"] = FilterTreeQuery.ById("sides_material_construction_grade_id"),
      ["neckMaterialId"] = FilterTreeQuery.ById("neck_material_id"),
      ["neckMaterialConstructionGradeId"] = FilterTreeQuery.ById("neck_material_construction_grade_id"),
      ["fingerboardMaterialId"] = FilterTreeQuery.ById("fingerboard_material_id"),
      ["fingerboardMaterialConstructionGradeId"] = FilterTreeQuery.ById("fingerboard_material_construction_grade_id"),
      ["bridgeMaterialId"] = FilterTreeQuery.ById("bridge_material_id"),
      ["bridgeMaterialConstructionGradeId"] = FilterTreeQuery.ById("bridge_material_construction_grade_id"),
      ["bindingMaterialId"] = FilterTreeQuery.ById("binding_material_id"),
      ["saddleMaterialId"] = FilterTreeQuery.ById("saddle_material_id"),
      ["nutMaterialId"] = FilterTreeQuery.ById("nut_material_id"),
      ["bridgePinMaterialId"] = FilterTreeQuery.ById("bridge_pin_material_id")
    };
}

public class LuthierSearchParams : DirectorySearchParams<Luthier>
{
  internal override string DirectoryName => "luthiers";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry()
    };
}

public class BrandSearchParams : DirectorySearchParams<Brand>
{
  internal override string DirectoryName => "brands";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry()
    };
}

public class GuitaristSearchParams : DirectorySearchParams<Guitarist>
{
  internal override string DirectoryName => "guitarists";

  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["countryId"] = FilterTreeQuery.ByCountry(),
      ["guitarId"] = FilterTreeQuery.ByGuitaristLink("guitarists_guitars", "guitar_id"),
      ["brandId"] = FilterTreeQuery.ByGuitaristLink("guitarists_brands", "brand_id"),
      ["luthierId"] = FilterTreeQuery.ByGuitaristLink("guitarists_luthiers", "luthier_id")
    };
}
