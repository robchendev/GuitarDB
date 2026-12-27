namespace Backend.Common;

internal static class ExternalLink
{
  public const int MaxUrlLength = 2048;
  public const int MaxWebsites = 10;

  public static bool IsValid(string? value)
    => !string.IsNullOrWhiteSpace(value)
      && value.Length <= MaxUrlLength
      && !value.Any(c => char.IsWhiteSpace(c) || char.IsControl(c) || c == '\\')
      && (value.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
        || value.StartsWith("http://", StringComparison.OrdinalIgnoreCase))
      && Uri.TryCreate(value, UriKind.Absolute, out var uri)
      && !string.IsNullOrEmpty(uri.Host)
      && string.IsNullOrEmpty(uri.UserInfo);
}
