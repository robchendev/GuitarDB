namespace Backend.Common;

internal static class StreamingPlatforms
{
  public static bool IsValid(string? platform)
    => platform is "YouTube" or "Apple Music" or "Amazon Music" or "Spotify" or "YouTube Music" or "Deezer" or "Other";
}
