namespace Backend.Common;

internal static class ExternalLink
{
  public static bool IsValid(string? value)
    => !string.IsNullOrWhiteSpace(value)
      && value.Length <= 2048
      && !value.Any(c => char.IsWhiteSpace(c) || char.IsControl(c) || c == '\\')
      && (value.StartsWith("https://", StringComparison.OrdinalIgnoreCase)
        || value.StartsWith("http://", StringComparison.OrdinalIgnoreCase))
      && Uri.TryCreate(value, UriKind.Absolute, out var uri)
      && !string.IsNullOrEmpty(uri.Host)
      && string.IsNullOrEmpty(uri.UserInfo);
}
