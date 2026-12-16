using System.Text.RegularExpressions;
using Markdig;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;
using Microsoft.AspNetCore.WebUtilities;

namespace Backend.Common;

public static partial class TutorialMarkdown
{
  private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder().Build();

  public static string? Validate(string body)
  {
    var document = Markdown.Parse(body, Pipeline);
    foreach (var image in document.Descendants<LinkInline>().Where(link => link.IsImage))
    {
      if (!IsHttps(image.Url))
        return "Images must use an absolute HTTPS URL without credentials.";
      if (!image.Descendants<LiteralInline>().Any(text => !string.IsNullOrWhiteSpace(text.Content.ToString())))
        return "Every image must have descriptive alternative text.";
    }
    foreach (var block in document.Descendants<FencedCodeBlock>()
      .Where(block => string.Equals(block.Info, "youtube", StringComparison.OrdinalIgnoreCase)))
    {
      var firstLine = block.Lines.ToString().Replace("\r\n", "\n").Split('\n')[0].Trim();
      if (!IsYouTube(firstLine))
        return "YouTube blocks must begin with a valid HTTPS YouTube video URL.";
    }
    var notation = document.Descendants<FencedCodeBlock>()
      .Where(block => string.Equals(block.Info, "tab", StringComparison.OrdinalIgnoreCase)).ToArray();
    if (notation.Length > 20) return "A tutorial can contain at most 20 notation blocks.";
    if (notation.Any(block => !HasValidNotationOptions(block)))
      return "Invalid Tab options.";
    if (notation.Any(block => !Guid.TryParseExact(block.Lines.ToString().Trim(), "D", out _)))
      return "Tab blocks must contain a valid notation score ID.";
    return null;
  }

  public static HashSet<Guid> NotationIds(string body)
    => Markdown.Parse(body, Pipeline).Descendants<FencedCodeBlock>()
      .Where(block => string.Equals(block.Info, "tab", StringComparison.OrdinalIgnoreCase))
      .Where(HasValidNotationOptions)
      .Select(block => Guid.TryParseExact(block.Lines.ToString().Trim(), "D", out var id) ? (Guid?)id : null)
      .OfType<Guid>().ToHashSet();

  private static bool HasValidNotationOptions(FencedCodeBlock block)
  {
    var flags = (block.Arguments ?? "").Split([' ', '\t'], StringSplitOptions.RemoveEmptyEntries);
    return flags.Distinct(StringComparer.Ordinal).Count() == flags.Length
      && !(flags.Contains("standard=false") && flags.Contains("tab=false"))
      && flags.All(flag => flag is "standard=false" or "tab=false" or "playback=false" or "header=false" or "wrist-thump=true" or "thumb-slap=true");
  }

  public static bool IsHttps(string? value)
    => value is { Length: > 0 and <= 2048 } && !value.Any(char.IsWhiteSpace)
      && !value.Contains('\\') && Uri.TryCreate(value, UriKind.Absolute, out var uri)
      && uri.Scheme == Uri.UriSchemeHttps && !string.IsNullOrEmpty(uri.Host)
      && string.IsNullOrEmpty(uri.UserInfo) && uri.IsDefaultPort;

  public static bool IsYouTube(string value)
  {
    if (!IsHttps(value)) return false;
    var uri = new Uri(value);
    string? id;
    if (uri.Host == "youtu.be")
      id = uri.AbsolutePath.TrimStart('/');
    else if (uri.Host is "youtube.com" or "www.youtube.com" or "m.youtube.com")
    {
      if (uri.AbsolutePath == "/watch")
      {
        var query = QueryHelpers.ParseQuery(uri.Query);
        id = query.TryGetValue("v", out var video) && video.Count == 1 ? video[0] : null;
      }
      else
      {
        var parts = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        id = parts.Length == 2 && parts[0] is "embed" or "shorts" ? parts[1] : null;
      }
    }
    else return false;
    return id != null && VideoId().IsMatch(id);
  }

  [GeneratedRegex(@"^[A-Za-z0-9_-]{11}$")]
  private static partial Regex VideoId();
}
