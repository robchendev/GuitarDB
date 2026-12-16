using System.Text.RegularExpressions;

namespace Backend.Common;

internal static partial class MultilineText
{
  [GeneratedRegex(@"[ \t]+|\n(?:[^\S\n]*\n)+")]
  private static partial Regex WhitespaceRuns();

  public static string Normalize(string text)
    => WhitespaceRuns().Replace(text.Trim().Replace("\r\n", "\n").Replace('\r', '\n'),
      static match => match.ValueSpan[0] == '\n' ? "\n\n" : " ");
}
