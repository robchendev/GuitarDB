namespace Backend.Services.RevisionContent;

internal static class RevisionText
{
  public static string? NormalizeDescription(string? value)
    => string.IsNullOrWhiteSpace(value) ? null : value;
}
