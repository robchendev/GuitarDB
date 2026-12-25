using System.Text.Json;
using Backend.Entities.Catalog;

namespace Backend.Tests.Integration;

public sealed class CountryLookupTests : ApiTest
{
  [Theory]
  [InlineData("?name=united", "us")]
  [InlineData("?id=US", "us")]
  [InlineData("?name=%25", "xx")]
  public async Task Country_lookup_filters_names_and_codes_without_treating_names_as_patterns(string query, string expected)
  {
    await AddCountries();
    var result = await Read<JsonElement>(await Anonymous.GetAsync("/api/countries" + query, TestContext.Current.CancellationToken));
    Assert.Equal(expected, Assert.Single(result.EnumerateArray()).GetProperty("id").GetString());
  }

  [Fact]
  public async Task Unfiltered_country_reads_supply_the_existing_directory_options()
  {
    await AddCountries();
    var result = await Read<JsonElement>(await Anonymous.GetAsync("/api/countries", TestContext.Current.CancellationToken));
    Assert.Equal(new[] { "cn", "xx", "us" }, result.EnumerateArray().Select(country => country.GetProperty("id").GetString()));
  }

  private Task AddCountries() => InDatabase(async db =>
  {
    db.Countries.AddRange(
      new Country { Id = "us", Name = "United States" },
      new Country { Id = "cn", Name = "China" },
      new Country { Id = "xx", Name = "Percent_% island" });
    await db.SaveChangesAsync(TestContext.Current.CancellationToken);
  });
}
