using System.Linq.Expressions;
using Backend.Common.Params;
using Backend.Entities;

namespace Backend.Common;

internal sealed record FilterRelationship(Type EntityType, LambdaExpression Selector, LambdaExpression? Collection = null);

internal sealed record FilterContext(
  Type EntityType,
  IReadOnlyDictionary<string, FilterRule> Fields,
  IReadOnlyDictionary<string, FilterRelationship> Relationships)
{
  internal static FilterContext For(Type type, bool nested = false)
  {
    IReadOnlyDictionary<string, FilterRule> fields = type == typeof(Guitar) ? new GuitarSearchParams().FilterFields
      : type == typeof(Guitarist) ? new GuitaristSearchParams().FilterFields
      : type == typeof(Brand) ? new BrandSearchParams().FilterFields
      : type == typeof(Luthier) ? new LuthierSearchParams().FilterFields
      : type == typeof(Pickup) ? new PickupSearchParams().FilterFields
      : type == typeof(StringSet) ? new StringSetSearchParams().FilterFields
      : type == typeof(TunerMachineHead) ? new TunerMachineHeadSearchParams().FilterFields
      : type == typeof(Tutorial) ? new TutorialSearchParams().FilterFields
      : type == typeof(GuitarPickup) ? MountFields
      : throw new InvalidOperationException("Unsupported filter context.");
    var relationships = new Dictionary<string, FilterRelationship>(StringComparer.Ordinal);
    if (type == typeof(Guitar))
    {
      relationships["brandId"] = Reference<Guitar, Brand>(g => g.Brand);
      relationships["luthierId"] = Reference<Guitar, Luthier>(g => g.Luthier);
      relationships["stringSetId"] = Reference<Guitar, StringSet>(g => g.StringSet);
      relationships["tunerMachineHeadId"] = Reference<Guitar, TunerMachineHead>(g => g.TunerMachineHead);
      relationships["pickupId"] = Many<Guitar, GuitarPickup, GuitarPickup>(g => g.Pickups, mount => mount);
      relationships["pickupBrandId"] = Many<Guitar, GuitarPickup, Brand>(g => g.Pickups, mount => mount.Pickup!.Brand);
    }
    else if (type == typeof(Guitarist))
    {
      relationships["guitarId"] = Many<Guitarist, GuitaristGuitar, Guitar>(g => g.Guitars, link => link.Guitar);
      relationships["brandId"] = Many<Guitarist, GuitaristBrand, Brand>(g => g.Brands, link => link.Brand);
      relationships["luthierId"] = Many<Guitarist, GuitaristLuthier, Luthier>(g => g.Luthiers, link => link.Luthier);
    }
    else if (type == typeof(Pickup))
      relationships["brandId"] = Reference<Pickup, Brand>(p => p.Brand);
    else if (type == typeof(StringSet))
      relationships["brandId"] = Reference<StringSet, Brand>(s => s.Brand);
    else if (type == typeof(TunerMachineHead))
      relationships["brandId"] = Reference<TunerMachineHead, Brand>(t => t.Brand);
    else if (type == typeof(GuitarPickup))
      relationships["pickupBrandId"] = Reference<GuitarPickup, Brand>(mount => mount.Pickup!.Brand);
    if (nested && Identity(type) is { } identity)
      fields = new Dictionary<string, FilterRule>(fields, StringComparer.Ordinal) { [identity] = FilterTreeQuery.ById("id") };
    return new FilterContext(type, fields, relationships);
  }

  private static string? Identity(Type type)
    => type == typeof(Guitar) ? "guitarId" : type == typeof(Brand) ? "brandId"
      : type == typeof(Luthier) ? "luthierId" : type == typeof(Pickup) ? "pickupId"
      : type == typeof(StringSet) ? "stringSetId" : type == typeof(TunerMachineHead) ? "tunerMachineHeadId" : null;

  private static FilterRelationship Reference<TEntity, TRelated>(Expression<Func<TEntity, TRelated?>> selector)
    where TRelated : class => new(typeof(TRelated), selector);

  private static FilterRelationship Many<TEntity, TLink, TRelated>(
    Expression<Func<TEntity, IEnumerable<TLink>>> collection, Expression<Func<TLink, TRelated?>> selector)
    where TRelated : class => new(typeof(TRelated), selector, collection);

  private static readonly IReadOnlyDictionary<string, FilterRule> MountFields = new Dictionary<string, FilterRule>
  {
    ["pickupId"] = Mount(p => p.PickupId, FilterTreeQuery.ById("")),
    ["pickupPosition"] = Mount(p => p.Position, FilterTreeQuery.Enum<Enums.PickupPosition>("")),
    ["pickupBrandId"] = Mount(p => p.Pickup!.BrandId, FilterTreeQuery.ById("")),
    ["pickupSensingTechnology"] = FilterTreeQuery.SensingTechnology<GuitarPickup>(p => p.Pickup!.SensingTechnologies),
    ["pickupMagneticCoilConstruction"] = Mount(p => p.Pickup!.MagneticCoilConstruction, FilterTreeQuery.Enum<Enums.MagneticCoilConstruction>("")),
    ["pickupPowerRequirement"] = Mount(p => p.Pickup!.PowerRequirement, FilterTreeQuery.Enum<Enums.PickupPowerRequirement>(""))
  };

  private static FilterRule Mount<TValue>(Expression<Func<GuitarPickup, TValue>> selector, FilterRule rule)
    => rule with { Selector = selector };

  internal bool IsValid(FilterGroup root)
  {
    var remaining = FilterGroup.MaxItems;
    return Group(root, this, 0, null, false);

    bool Group(FilterGroup group, FilterContext context, int depth, string? enclosingFieldset, bool scopePayload)
    {
      if (depth > FilterGroup.MaxGroupDepth || !System.Enum.IsDefined(group.Operator)
        || group.Excluded && group.Fieldset is null
        || scopePayload && group.Fieldset is not null)
        return false;
      var fieldset = group.Fieldset ?? enclosingFieldset;
      var category = fieldset is not null && FilterTreeEncoding.IsCategory(fieldset);
      if (group.Fieldset is { } declared)
      {
        if (context.EntityType != typeof(Guitar) || !FilterTreeEncoding.IsFieldset(declared))
          return false;
        if (enclosingFieldset is not null && (enclosingFieldset != "materials" || declared == "materials" || category))
          return false;
      }
      foreach (var node in group.Items)
      {
        if (--remaining < 0) return false;
        switch (node)
        {
          case FilterGroup child:
            if (!Group(child, context, depth + 1, fieldset, false)) return false;
            break;
          case FilterScope scope:
            if (fieldset is not null && !category || scope.Comparison is not ("eq" or "ne")
              || !context.Relationships.TryGetValue(scope.Field, out var relationship)
              || !Group(scope.Value, For(relationship.EntityType, nested: true), depth + 1, null, true))
              return false;
            break;
          case FilterCondition condition:
            if (fieldset == "materials" || fieldset is not null && !category && !PartFields(fieldset).Contains(condition.Field)
              || !context.Fields.TryGetValue(condition.Field, out var rule) || !rule.IsValid(condition))
              return false;
            break;
          default:
            return false;
        }
      }
      return true;
    }
  }

  private static IEnumerable<string> PartFields(string fieldset)
  {
    yield return fieldset + "Id";
    if (fieldset is "fingerboardMaterial" or "neckMaterial" or "topMaterial" or "backMaterial" or "sidesMaterial" or "bridgeMaterial")
      yield return fieldset + "ConstructionGradeId";
  }
}
