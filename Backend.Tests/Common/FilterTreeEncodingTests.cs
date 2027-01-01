using System.Globalization;
using System.Text.Json;
using Backend.Common;
using Backend.Common.Params;
using Backend.Entities;
using Backend.Tests.Integration;

namespace Backend.Tests.Common;

public sealed class FilterTreeEncodingTests
{
  [Fact]
  public void Compact_scopes_and_material_fieldsets_restore_exact_values_and_contexts()
  {
    const string json = """
      {"operator":"and","items":[
        {"field":"pickupId","comparison":"ne","value":{"operator":"and","items":[
          {"field":"pickupPosition","value":1},
          {"field":"pickupBrandId","value":{"operator":"or","items":[{"field":"brandId","value":7}]}}]}},
        {"operator":"and","fieldset":"materials","items":[
          {"operator":"or","fieldset":"topMaterial","items":[{"field":"topMaterialId","value":8}]},
          {"operator":"and","fieldset":"bodyMaterial","items":[]}]}]}
      """;
    using var document = JsonDocument.Parse(json);
    var compact = FilterGroup.Parse(CompactFilters.Encode(document.RootElement), CultureInfo.InvariantCulture);
    Assert.True(JsonElement.DeepEquals(document.RootElement,
      JsonSerializer.SerializeToElement(Explicit(compact))));
    Assert.True(FilterContext.For(typeof(Guitar)).IsValid(compact));
  }

  [Theory]
  [InlineData("""{"operator":"and","items":[{"field":"pickupId","value":{"operator":"and","items":[{"field":"countryId","value":"US"}]}}]}""")]
  [InlineData("""{"operator":"and","items":[{"field":"brandId","comparison":"gt","value":{"operator":"and","items":[]}}]}""")]
  [InlineData("""{"operator":"and","items":[{"field":"brandId","value":{"operator":"and","fieldset":"materials","items":[]}}]}""")]
  [InlineData("""{"operator":"and","fieldset":"topMaterial","items":[{"field":"backMaterialId","value":1}]}""")]
  [InlineData("""{"operator":"and","fieldset":"materials","items":[{"field":"topMaterialId","value":1}]}""")]
  [InlineData("""{"operator":"and","fieldset":"hardware","items":[{"field":"countryId","value":{"operator":"and","items":[]}}]}""")]
  [InlineData("""{"operator":"and","fieldset":"hardware","items":[{"operator":"and","fieldset":"body","items":[]}]}""")]
  [InlineData("""{"operator":"and","fieldset":"materials","items":[{"operator":"and","fieldset":"body","items":[{"field":"reviewCount","value":2}]}]}""")]
  public void Wrong_contexts_and_malformed_scope_payloads_cannot_build_queries(string json)
  {
    using var document = JsonDocument.Parse(json);
    var encoded = CompactFilters.Encode(document.RootElement);
    Assert.True(!FilterGroup.TryParse(encoded, CultureInfo.InvariantCulture, out var group)
      || !FilterContext.For(typeof(Guitar)).IsValid(group));
  }

  [Fact]
  public void Scope_containers_share_the_node_and_depth_budgets_with_ordinary_groups()
  {
    object Condition() => new { field = "countryId", value = "US" };
    object Scope(int count) => new { field = "brandId", value = new { @operator = "and", items = Enumerable.Range(0, count).Select(_ => Condition()).ToArray() } };
    object Root(object child) => new { @operator = "and", items = new[] { child } };
    var accepted = JsonSerializer.SerializeToElement(Root(Scope(FilterGroup.MaxItems - 1)));
    var rejected = JsonSerializer.SerializeToElement(Root(Scope(FilterGroup.MaxItems)));
    var acceptedGroup = FilterGroup.Parse(CompactFilters.Encode(accepted), null);
    Assert.True(FilterContext.For(typeof(Guitar)).IsValid(acceptedGroup));
    Assert.False(FilterGroup.TryParse(CompactFilters.Encode(rejected), null, out _));
    object deep = Scope(0);
    for (var index = 0; index < FilterGroup.MaxGroupDepth; index++) deep = Root(deep);
    Assert.True(FilterGroup.TryParse(CompactFilters.Encode(deep), null, out _));
    Assert.False(FilterGroup.TryParse(CompactFilters.Encode(Root(deep)), null, out _));
    Assert.False(FilterGroup.TryParse(new string('0', FilterGroup.MaxLength + 1), null, out _));
    Assert.False(FilterContext.For(typeof(Brand)).IsValid(new FilterGroup(FilterOperator.And, [], "materials")));
    Assert.False(FilterContext.For(typeof(Brand)).IsValid(new FilterGroup(FilterOperator.And,
      [new FilterCondition("brandId", JsonSerializer.SerializeToElement(1), "eq")])));
  }

  [Theory]
  [InlineData("body")]
  [InlineData("dimensions")]
  [InlineData("neck")]
  [InlineData("hardware")]
  [InlineData("electronics")]
  public void Generic_categories_accept_supported_entity_fields_and_relationships_without_category_whitelists(string category)
  {
    var tree = new
    {
      @operator = "or",
      fieldset = category,
      excluded = true,
      items = new object[] {
        new { field = "reviewCount", value = 2, comparison = "gte" },
        new { field = "brandId", value = new { @operator = "and", items = new[] { new { field = "brandId", value = 1 } } } }
      }
    };
    var compact = FilterGroup.Parse(CompactFilters.Encode(tree), null);
    Assert.True(FilterContext.For(typeof(Guitar)).IsValid(compact));
    Assert.False(FilterContext.For(typeof(Brand)).IsValid(compact));
    Assert.True(JsonElement.DeepEquals(JsonSerializer.SerializeToElement(tree),
      JsonSerializer.SerializeToElement(Explicit(compact))));
  }

  [Fact]
  public void Shared_compact_vectors_restore_exact_search_values_and_grouping()
  {
    using var vectors = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", "search-filter-encoding.json")));
    foreach (var vector in vectors.RootElement.EnumerateArray())
    {
      var group = FilterGroup.Parse(vector.GetProperty("encoded").GetString()!, CultureInfo.InvariantCulture);
      Assert.True(JsonElement.DeepEquals(vector.GetProperty("tree"), JsonSerializer.SerializeToElement(Explicit(group))));
      Assert.Equal(vector.GetProperty("encoded").GetString(), CompactFilters.Encode(vector.GetProperty("tree")));
    }
  }

  [Theory]
  [InlineData("")]
  [InlineData("0")]
  [InlineData("0120")]
  [InlineData("0120Oa0")]
  [InlineData("01-0000000")]
  [InlineData("01270")]
  [InlineData("012N70")]
  [InlineData("015800")]
  [InlineData("015802000000")]
  [InlineData("0158010Y0i-XPL")]
  [InlineData("015801800")]
  [InlineData("018w1_")]
  [InlineData("018w1--")]
  [InlineData("018w1_M")]
  [InlineData("0120?")]
  [InlineData("010101010100")]
  [InlineData("017N723")]
  [InlineData("017N70")]
  [InlineData("017N710")]
  [InlineData("017N813")]
  [InlineData("012N713")]
  public void Malformed_compact_filters_do_not_produce_a_query_tree(string encoded)
    => Assert.False(FilterGroup.TryParse(encoded, CultureInfo.InvariantCulture, out _));

  internal static object Explicit(FilterNode node) => node switch
  {
    FilterGroup group when group.Fieldset is not null && group.Excluded => new
    {
      @operator = group.Operator == FilterOperator.And ? "and" : "or",
      items = group.Items.Select(Explicit).ToArray(),
      fieldset = group.Fieldset,
      excluded = true
    },
    FilterGroup group when group.Fieldset is not null => new
    {
      @operator = group.Operator == FilterOperator.And ? "and" : "or",
      items = group.Items.Select(Explicit).ToArray(),
      fieldset = group.Fieldset
    },
    FilterGroup group => new
    {
      @operator = group.Operator == FilterOperator.And ? "and" : "or",
      items = group.Items.Select(Explicit).ToArray()
    },
    FilterCondition condition when condition.ChoiceOperator is { } choiceOperator => new
    {
      field = condition.Field,
      value = condition.Value,
      choiceOperator = choiceOperator == FilterOperator.And ? "and" : "or"
    },
    FilterCondition condition when condition.Comparison == "eq" => new { field = condition.Field, value = condition.Value },
    FilterCondition condition => new { field = condition.Field, value = condition.Value, comparison = condition.Comparison },
    FilterScope scope when scope.Comparison == "eq" => new { field = scope.Field, value = Explicit(scope.Value) },
    FilterScope scope => new { field = scope.Field, value = Explicit(scope.Value), comparison = scope.Comparison },
    _ => throw new InvalidOperationException()
  };
}
