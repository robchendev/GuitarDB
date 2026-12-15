using System.Text.RegularExpressions;

namespace Backend.Common;

public static partial class DiscussionMentions
{
  [GeneratedRegex(@"(?<![\w@.-])@([A-Za-z0-9-]{3,20})(?![\w@-])")]
  private static partial Regex MentionPattern();

  public static IEnumerable<(int Start, int Length, string NormalizedName)> Find(string? body)
    => body == null
      ? []
      : MentionPattern().Matches(body)
        .Select(match => (match.Index, match.Length, match.Groups[1].Value.ToUpperInvariant()));
}
