using System.Text.RegularExpressions;
using System.Reflection;
using System.Globalization;
using AlphaTab;
using AlphaTab.Importer;
using AlphaTab.Importer.AlphaTex;
using AlphaTab.Midi;
using AlphaTab.Model;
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
  public const int MaxTotalNotationLength = 10_000;
  public const int MaxNotationBlocks = 20;
  private static readonly MarkdownPipeline Pipeline = new MarkdownPipelineBuilder().Build();

  public static string? Validate(string body, bool draft = false)
  {
    if (body.Length > MaxBodyLength)
      return "Body exceeds the supported length.";
    var document = Markdown.Parse(body, Pipeline);
    if (ValidateGlossary(document) is { } glossaryError) return glossaryError;
    if (body.Length - document.Descendants<FencedCodeBlock>()
      .Where(block => IsTab(block) && TryNotationSource(body, block, out _))
      .Sum(block => block.Span.Length) > MaxProseLength)
      return "Body exceeds the supported length.";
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
      var recognized = TryNotationSource(body, block, out var source);
      var length = recognized ? source.Length : block.Span.Length;
      if (length > MaxNotationLength)
        return "Invalid Tab options or alphaTex source length.";
      totalNotationLength += length;
      if (draft) continue;
      if (!recognized)
        return "Invalid Tab options or alphaTex source length.";
      if (totalNotationLength > MaxTotalNotationLength)
        return "Total alphaTex source exceeds the supported length.";
      if (ValidateNotation(source) is { } error) return error;
    }
    if (totalNotationLength > MaxTotalNotationLength)
      return "Total alphaTex source exceeds the supported length.";
    return null;
  }

  private static string? ValidateGlossary(MarkdownDocument document)
  {
    var blocks = document.Descendants<FencedCodeBlock>().Where(block => block.Info == "glossary").ToArray();
    if (blocks.Length > 1) return "Use one glossary block per tutorial.";
    var definitions = new Dictionary<string, string>(StringComparer.Ordinal);
    foreach (var block in blocks)
      foreach (var line in block.Lines.ToString().Split('\n'))
      {
        if (string.IsNullOrWhiteSpace(line)) continue;
        var delimiter = line.IndexOf('|');
        var term = delimiter < 0 ? "" : line[..delimiter].Trim();
        var definition = delimiter < 0 ? "" : line[(delimiter + 1)..].Trim();
        if (term.Length == 0 || definition.Length == 0)
          return "Each glossary line must contain a term and definition separated by |.";
        if (definitions.TryGetValue(term, out var previous) && previous != definition)
          return $"Glossary term \"{term}\" has conflicting definitions.";
        definitions[term] = definition;
      }
    return null;
  }

  private static string? ValidateNotation(string source)
  {
    try
    {
      var tree = new AlphaTexParser(source).Read();
      double beatCount = 0, noteCount = 0;
      foreach (var beat in tree.Bars.SelectMany(bar => bar.Beats))
      {
        var repeat = beat.BeatMultiplierValue?.Value ?? 1;
        beatCount += repeat;
        noteCount += repeat * (beat.Notes?.Notes.Count ?? 0);
        if (!double.IsFinite(repeat) || repeat < 1 || repeat != Math.Truncate(repeat)
          || beatCount > 16_384 || noteCount > 20_000)
          return "The score exceeds the supported notation complexity.";
      }
      var importer = new AlphaTexImporter();
      importer.InitFromString("\\tempo 60\n" + source, new Settings());
      var score = importer.ReadScore();
      var opening = score.MasterBars.FirstOrDefault()?.TempoAutomations.LastOrDefault(tempo => tempo.RatioPosition == 0);
      if (opening is not null && (!double.IsFinite(opening.Value) || opening.Value is < 20 or > 600))
        return "Invalid tab";
      var staves = score.Tracks.SelectMany(track => track.Staves).ToArray();
      var beats = staves.SelectMany(staff => staff.Bars).SelectMany(bar => bar.Voices)
        .SelectMany(voice => voice.Beats).ToArray();
      return score.MasterBars.Count is 0 or > 1024 || staves.Length is 0 or > 16
        || beats.Length > 16_384 || beats.Sum(beat => beat.Notes.Count) > 20_000
        || !WithinPlaybackBudget(score)
          ? "The score exceeds the supported notation complexity."
          : null;
    }
    catch (AlphaTabError)
    {
      return "Invalid tab";
    }
  }

  private static bool WithinPlaybackBudget(Score score)
  {
    // alphaTab 1.9 keeps its native repeat/direction controller internal.
    var type = typeof(MidiFileGenerator).Assembly.GetType("AlphaTab.Midi.MidiPlaybackController", throwOnError: true)!;
    var controller = Activator.CreateInstance(type, score)!;
    var finished = type.GetProperty("Finished")!;
    var index = type.GetProperty("Index")!;
    var shouldPlay = type.GetProperty("ShouldPlay")!;
    var process = type.GetMethod("ProcessCurrent")!;
    var next = type.GetMethod("MoveNext")!;
    var generator = new MidiFileGenerator(score, new Settings(), new AlphaSynthMidiFileHandler(new MidiFile()));
    var resolve = typeof(MidiFileGenerator).GetMethod("_getPlaybackBar", BindingFlags.Instance | BindingFlags.NonPublic)!;
    var work = score.MasterBars.Select((_, barIndex) =>
    {
      var source = score.Tracks.SelectMany(track => track.Staves)
        .Select(staff => (Bar)resolve.Invoke(generator, [staff.Bars[barIndex]])!)
        .SelectMany(bar => bar.Voices).Where(voice => !voice.IsEmpty || voice.Bar.IsEmpty && voice.Index == 0)
        .SelectMany(voice => voice.Beats).ToArray();
      return (Beats: source.Length, Notes: source.Sum(beat => beat.Notes.Count));
    }).ToArray();
    var visits = 0;
    var beats = 0;
    var notes = 0;
    while (!(bool)finished.GetValue(controller)!)
    {
      if (++visits > 16_384) return false;
      var current = (int)(double)index.GetValue(controller)!;
      process.Invoke(controller, null);
      if ((bool)shouldPlay.GetValue(controller)!)
      {
        beats += work[current].Beats;
        notes += work[current].Notes;
        if (beats > 16_384 || notes > 20_000) return false;
      }
      next.Invoke(controller, null);
    }
    return true;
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
      if (key == "stretch-force")
      {
        if (value.Any(character => !char.IsAsciiDigit(character) && character != '.')
          || !double.TryParse(value, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var force)
          || !double.IsFinite(force) || force <= 0)
          return false;
        continue;
      }
      if (key is not ("wrist-thump" or "thumb-slap") || value is not ("enabled" or "disabled"))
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
}
