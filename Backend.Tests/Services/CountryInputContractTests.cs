using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Backend.DTOs;

namespace Backend.Tests.Services;

public class CountryInputContractTests
{
  [Theory]
  [InlineData(null, true)]
  [InlineData("us", true)]
  [InlineData("cn", true)]
  [InlineData("", false)]
  [InlineData("u", false)]
  [InlineData("usa", false)]
  public void AllCountryInputsUseTheExistingBrandLengthContract(string? countryId, bool valid)
  {
    object[] inputs =
    [
      new BrandCreateRevisionDto { Name = "Brand", Comment = "Country", CountryId = countryId },
      new GuitarCreateRevisionDto { Name = "Guitar", Comment = "Country", CountryId = countryId },
      new LuthierCreateRevisionDto { Name = "Luthier", Comment = "Country", CountryId = countryId }
    ];

    foreach (var input in inputs)
      Assert.Equal(valid, Validator.TryValidateObject(input, new ValidationContext(input), [], true));
  }

  [Fact]
  public void OmittedAndExplicitNullInputsHaveTheSameClearingValue()
  {
    var options = new JsonSerializerOptions(JsonSerializerDefaults.Web);
    const string omitted = """{"name":"Entity","comment":"Clear country"}""";
    const string explicitNull = """{"name":"Entity","comment":"Clear country","countryId":null}""";
    const string selected = """{"name":"Entity","comment":"Select country","countryId":"cn"}""";

    Assert.Null(JsonSerializer.Deserialize<GuitarCreateRevisionDto>(omitted, options)!.CountryId);
    Assert.Null(JsonSerializer.Deserialize<GuitarCreateRevisionDto>(explicitNull, options)!.CountryId);
    Assert.Null(JsonSerializer.Deserialize<LuthierCreateRevisionDto>(omitted, options)!.CountryId);
    Assert.Null(JsonSerializer.Deserialize<LuthierCreateRevisionDto>(explicitNull, options)!.CountryId);
    Assert.Equal("cn", JsonSerializer.Deserialize<GuitarCreateRevisionDto>(selected, options)!.CountryId);
    Assert.Equal("cn", JsonSerializer.Deserialize<LuthierCreateRevisionDto>(selected, options)!.CountryId);
  }
}
