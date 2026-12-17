using Backend.Common;

namespace Backend.Tests.Services;

public class TutorialMarkdownTests
{
  [Theory]
  [InlineData("```tab\n---\n0.6.4\n```", 0)]
  [InlineData("```tab\r\ntempo: dotted-quarter = 80\r\n---\r\n\\ts 6 8\r\n. 3.3.8 4.3 5.3 6.3 7.3 8.3\r\n```", 0)]
  [InlineData("Prose\n\n```tab\nthumb-slap: enabled\n---\n0.6.4\n```", 7)]
  public void Prose_length_excludes_only_recognized_inline_notation(string body, int expected)
    => Assert.Equal(expected, TutorialMarkdown.ProseLength(body));

  [Theory]
  [InlineData("![Finger position](https://images.example.test/fingering.png)")]
  [InlineData("```youtube\nhttps://www.youtube.com/watch?v=abcdefghijk\nA fingerpicking demonstration\n```")]
  [InlineData("```youtube\nhttps://youtu.be/abcdefghijk\n```")]
  [InlineData("```youtube\nhttps://www.youtube.com/shorts/abcdefghijk\n```")]
  [InlineData("```text\nExample image syntax: ![](relative.png)\n```")]
  public void Accepts_supported_markdown_media(string body) => Assert.Null(TutorialMarkdown.Validate(body));

  [Theory]
  [InlineData("![Finger position](http://images.example.test/fingering.png)")]
  [InlineData("![](https://images.example.test/fingering.png)")]
  [InlineData("![Finger position](fingering.png)")]
  [InlineData("```youtube\nhttps://video.example.test/watch?v=abcdefghijk\n```")]
  [InlineData("```youtube\nhttps://www.youtube.com/watch?v=short\n```")]
  [InlineData("```youtube\nA demonstration without its URL\n```")]
  [InlineData("![Finger position][image]\n\n[image]: http://images.example.test/fingering.png")]
  public void Rejects_unsupported_media_with_an_explanation(string body)
  {
    Assert.False(string.IsNullOrWhiteSpace(TutorialMarkdown.Validate(body)));
    Assert.False(string.IsNullOrWhiteSpace(TutorialMarkdown.Validate(body, draft: true)));
  }

  [Theory]
  [InlineData("quarter = 20")]
  [InlineData("quarter = 60")]
  [InlineData("dotted-quarter = 80")]
  [InlineData("dotted-quarter = 300")]
  [InlineData("quarter = 600")]
  [InlineData("dotted-quarter = 600")]
  public void Accepts_explicit_tempo_and_excludes_notation_from_prose(string tempo)
  {
    var body = $"```tab\ntempo: {tempo}\n---\n0.6.4\n```";
    Assert.Null(TutorialMarkdown.Validate(body));
    Assert.Equal(0, TutorialMarkdown.ProseLength(body));
  }

  [Theory]
  [InlineData("eighth = 80")]
  [InlineData("quarter = 0")]
  [InlineData("quarter = 19")]
  [InlineData("quarter = 601")]
  [InlineData("quarter = NaN")]
  [InlineData("quarter = 60\ntempo: quarter = 80")]
  public void Rejects_invalid_tempo_without_excluding_its_text(string tempo)
  {
    var body = $"```tab\ntempo: {tempo}\n---\n0.6.4\n```";
    Assert.NotNull(TutorialMarkdown.Validate(body));
    Assert.Null(TutorialMarkdown.Validate(body, draft: true));
    Assert.Equal(body.Length, TutorialMarkdown.ProseLength(body));
  }

  [Theory]
  [InlineData("```tab\nid: 11111111-1111-1111-1111-111111111111\n---\n0.6.4\n```")]
  [InlineData("```tab\nunknown: enabled\n---\n0.6.4\n```")]
  [InlineData("```tab\nthumb-slap: yes\n---\n0.6.4\n```")]
  [InlineData("```tab\nthumb-slap: enabled\nthumb-slap: disabled\n---\n0.6.4\n```")]
  [InlineData("```tab\n0.6.4\n```")]
  [InlineData("```tab\n---\n \t\n```")]
  [InlineData("```tab\n---\n0.6.4")]
  [InlineData("```tab options\n---\n0.6.4\n```")]
  [InlineData("````tab\n---\n0.6.4\n````")]
  [InlineData("~~~tab\n---\n0.6.4\n~~~")]
  [InlineData("```Tab\n---\n0.6.4\n```")]
  public void Rejects_invalid_wrappers_without_excluding_their_text(string body)
  {
    Assert.NotNull(TutorialMarkdown.Validate(body));
    Assert.Null(TutorialMarkdown.Validate(body, draft: true));
    Assert.Equal(body.Length, TutorialMarkdown.ProseLength(body));
  }

  [Fact]
  public void Bounds_draft_sources_without_requiring_valid_native_alphaTex()
  {
    static string Fence(string source) => $"```tab\n---\n{source}\n```";
    var source = new string('a', TutorialMarkdown.MaxNotationLength - 2) + "😀";
    Assert.Null(TutorialMarkdown.Validate(Fence(source), draft: true));
    var oversized = Fence(source + "a");
    Assert.NotNull(TutorialMarkdown.Validate(oversized, draft: true));
    Assert.Equal(oversized.Length, TutorialMarkdown.ProseLength(oversized));
    Assert.NotNull(TutorialMarkdown.Validate(Fence("0.6.4" + new string('\r', TutorialMarkdown.MaxNotationLength))));
    var aggregate = string.Join("\n", Enumerable.Repeat(Fence(new string('a', 25_000)), 4));
    Assert.Null(TutorialMarkdown.Validate(aggregate, draft: true));
    Assert.NotNull(TutorialMarkdown.Validate(aggregate.Replace("---\n", "---\nb", StringComparison.Ordinal), draft: true));
    var blocks = string.Join("\n", Enumerable.Repeat(Fence("0.6.4"), 20));
    Assert.Null(TutorialMarkdown.Validate(blocks));
    Assert.NotNull(TutorialMarkdown.Validate(blocks + "\n" + Fence("0.6.4")));
    Assert.NotNull(TutorialMarkdown.Validate(blocks + "\n" + Fence("0.6.4"), draft: true));
  }
}
