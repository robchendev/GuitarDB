using Backend.Entities;

namespace Backend.Common.Params;

public class TunerMachineHeadSearchParams : DirectorySearchParams<TunerMachineHead>
{
  internal override string DirectoryName => "tuner machine heads";
  internal override IReadOnlyDictionary<string, FilterRule> FilterFields => Fields;
  private static readonly IReadOnlyDictionary<string, FilterRule> Fields =
    new Dictionary<string, FilterRule>(StringComparer.Ordinal)
    {
      ["brandId"] = FilterTreeQuery.ById("brand_id")
    };
}
