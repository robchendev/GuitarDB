namespace Backend.Services;

public sealed class SignUpOptions
{
  public Uri? PublicOrigin { get; }
  public string? ResendApiKey { get; }
  public string? From { get; }
  public string? GoogleClientId { get; }
  public string? GoogleClientSecret { get; }
  public bool EmailEnabled => ResendApiKey is not null;
  public bool GoogleEnabled => GoogleClientId is not null;

  public SignUpOptions(IConfiguration config)
  {
    string? Value(string key) => config[$"Authentication:{key}"] is { } value && !string.IsNullOrWhiteSpace(value)
      ? value.Trim() : null;

    ResendApiKey = Value("Resend:ApiKey");
    From = Value("Resend:From");
    GoogleClientId = Value("Google:ClientId");
    GoogleClientSecret = Value("Google:ClientSecret");
    if ((ResendApiKey is null) != (From is null))
      throw new InvalidOperationException("Configure both Authentication:Resend:ApiKey and Authentication:Resend:From.");
    if ((GoogleClientId is null) != (GoogleClientSecret is null))
      throw new InvalidOperationException("Configure both Authentication:Google:ClientId and Authentication:Google:ClientSecret.");

    var origin = Value("PublicOrigin");
    if (origin is null && !EmailEnabled && !GoogleEnabled) return;
    if (!Uri.TryCreate(origin, UriKind.Absolute, out var uri)
      || (uri.Scheme != Uri.UriSchemeHttps && !(uri.IsLoopback && uri.Scheme == Uri.UriSchemeHttp))
      || uri.AbsolutePath != "/" || uri.Query.Length != 0 || uri.Fragment.Length != 0 || uri.UserInfo.Length != 0)
      throw new InvalidOperationException("Authentication:PublicOrigin must be an HTTPS origin without a path, query, or credentials.");
    PublicOrigin = uri;
  }
}
