using System.Text.RegularExpressions;
using Markdig;
using Markdig.Syntax;
using Markdig.Syntax.Inlines;
using Microsoft.AspNetCore.WebUtilities;

namespace Backend.Common;

public static partial class TutorialMarkdown
{
  public const int MaxBodyLength = 120_000;
  public const int MaxProseLength = 100_000;
  public const int MaxNotationLength = 32_768;
  public const int MaxTotalNotationLength = 100_000;
  public const int MaxNotationBlocks = 20;
  private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder().Build();

  public static int ProseLength(string body)
    => body.Length - Markdown.Parse(body, Pipeline).Descendants<FencedCodeBlock>()
      .Where(block => IsTab(block) && TryNotationSource(body, block, out _))
      .Sum(block => block.Span.Length);

  public static string? Validate(string body)
  {
    if (body.Length > MaxBodyLength || ProseLength(body) > MaxProseLength)
      return "Body exceeds the supported length.";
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
      .Where(IsTab).ToArray();
    if (notation.Length > MaxNotationBlocks) return "A tutorial can contain at most 20 notation blocks.";
    var totalNotationLength = 0;
    foreach (var block in notation)
    {
      if (!TryNotationSource(body, block, out var source))
        return "Invalid Tab options or alphaTex source length.";
      totalNotationLength += source.Length;
    }
    if (totalNotationLength > MaxTotalNotationLength)
      return "Total alphaTex source exceeds the supported length.";
    return null;
  }

  private static bool IsTab(FencedCodeBlock block)
    => string.Equals(block.Info, "tab", StringComparison.OrdinalIgnoreCase);

  private static bool TryNotationSource(string body, FencedCodeBlock block, out string source)
  {
    source = string.Empty;
    var raw = body[block.Span.Start..(block.Span.End + 1)];
    var firstBreak = raw.IndexOf('\n');
    var lastBreak = raw.LastIndexOf('\n');
    if (firstBreak < 0 || lastBreak <= firstBreak
      || raw[..firstBreak] is not ("```tab" or "```tab\r")
      || raw[(lastBreak + 1)..] is not ("```" or "```\r"))
      return false;
    var contentEnd = raw[lastBreak - 1] == '\r' ? lastBreak - 1 : lastBreak;
    var content = raw[(firstBreak + 1)..contentEnd];
    var keys = new HashSet<string>(StringComparer.Ordinal);
    var offset = 0;
    while (offset < content.Length)
    {
      var end = content.IndexOf('\n', offset);
      if (end < 0) return false;
      var line = content[offset..end];
      if (line.EndsWith('\r')) line = line[..^1];
      offset = end + 1;
      if (line == "---")
      {
        source = content[offset..];
        return source.Length <= MaxNotationLength && !string.IsNullOrWhiteSpace(source);
      }
      var colon = line.IndexOf(':');
      if (colon < 0) return false;
      var key = line[..colon].Trim(' ', '\t');
      var value = line[(colon + 1)..].Trim(' ', '\t');
      if (!keys.Add(key)) return false;
      if (key == "tempo")
      {
        var tempo = Tempo().Match(value);
        if (!tempo.Success || !int.TryParse(tempo.Groups[2].Value, out var bpm) || bpm is < 20 or > 600)
          return false;
      }
      else if (key is not ("wrist-thump" or "thumb-slap") || value is not ("enabled" or "disabled"))
        return false;
    }
    return false;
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

  [GeneratedRegex(@"^(quarter|dotted-quarter)[ \t]*=[ \t]*([1-9][0-9]{0,2})$")]
  private static partial Regex Tempo();
}
