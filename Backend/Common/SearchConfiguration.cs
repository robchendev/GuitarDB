using System.Text.Json;

namespace Backend.Common;

internal static class SearchConfiguration
{
  public static int SoundProfileMinimumVotes { get; } = ReadMinimumVotes();

  private static int ReadMinimumVotes()
  {
    using var document = JsonDocument.Parse(File.ReadAllText(
      Path.Combine(AppContext.BaseDirectory, "config", "search.json")));
    var minimum = document.RootElement.GetProperty("soundProfileMinimumVotes").GetInt32();
    return minimum >= 0 ? minimum : throw new InvalidOperationException("Sound profile minimum votes must be nonnegative.");
  }
}
