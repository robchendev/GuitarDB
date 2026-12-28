using System.Globalization;
using System.Text.Json;
using Backend.Common.Params;

namespace Backend.Tests.Common;

public sealed class FilterTreeEncodingTests
{
  [Fact]
  public void Shared_compact_vectors_restore_exact_search_values_and_grouping()
  {
    using var vectors = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", "search-filter-encoding.json")));
    foreach (var vector in vectors.RootElement.EnumerateArray())
    {
      var group = FilterGroup.Parse(vector.GetProperty("encoded").GetString()!, CultureInfo.InvariantCulture);
      Assert.True(JsonElement.DeepEquals(vector.GetProperty("tree"), JsonSerializer.SerializeToElement(Explicit(group))));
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
  public void Malformed_compact_filters_do_not_produce_a_query_tree(string encoded)
    => Assert.False(FilterGroup.TryParse(encoded, CultureInfo.InvariantCulture, out _));

  internal static object Explicit(FilterNode node) => node switch
  {
    FilterGroup group => new
    {
      @operator = group.Operator == FilterOperator.And ? "and" : "or",
      items = group.Items.Select(Explicit).ToArray()
    },
    FilterCondition condition when condition.Comparison == "eq" => new { field = condition.Field, value = condition.Value },
    FilterCondition condition => new { field = condition.Field, value = condition.Value, comparison = condition.Comparison },
    _ => throw new InvalidOperationException()
  };
}
