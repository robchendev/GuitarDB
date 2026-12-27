using System.Text.Json;

namespace Backend.Common;

internal static class SearchConfiguration
{
  public static int SoundProfileMinimumVotes { get; }
  public static TimeSpan SoundProfileVoteStatisticsFullRebuildInterval { get; }

  static SearchConfiguration()
  {
    using var document = JsonDocument.Parse(File.ReadAllText(
      Path.Combine(AppContext.BaseDirectory, "config", "search.json")));
    var minimum = document.RootElement.GetProperty("soundProfileMinimumVotes").GetInt32();
    if (minimum < 0)
      throw new InvalidOperationException("Sound profile minimum votes must be nonnegative.");
    SoundProfileMinimumVotes = minimum;
    var hours = document.RootElement.GetProperty("soundProfileVoteStatisticsFullRebuildIntervalHours").GetDouble();
    var minimumPeriod = TimeSpan.FromMilliseconds(1);
    var maximumPeriod = TimeSpan.FromMilliseconds(uint.MaxValue - 1);
    if (!double.IsFinite(hours) || hours < minimumPeriod.TotalHours || hours > maximumPeriod.TotalHours)
      throw new InvalidOperationException("Sound profile vote statistics full rebuild interval must be a positive number of hours within timer limits.");
    SoundProfileVoteStatisticsFullRebuildInterval = TimeSpan.FromHours(hours);
  }
}
