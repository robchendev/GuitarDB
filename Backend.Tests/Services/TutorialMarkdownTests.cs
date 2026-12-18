using Backend.Common;

namespace Backend.Tests.Services;

public class TutorialMarkdownTests
{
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
  [InlineData("\\tempo 20")]
  [InlineData("\\tempo (120 hide)")]
  [InlineData("\\tempo 600 \"Fast\"")]
  public void Accepts_native_starting_tempo(string tempo)
  {
    var body = $"```tab\nstretch-force: 0.75\n---\n{tempo} . 0.6.4\n```";
    Assert.Null(TutorialMarkdown.Validate(body));
  }

  [Theory]
  [InlineData("\\tempo 19")]
  [InlineData("\\tempo (601 hide)")]
  public void Rejects_unsupported_starting_tempo_but_preserves_invalid_drafts(string tempo)
  {
    var body = $"```tab\n---\n{tempo} . 0.6.4\n```";
    Assert.NotNull(TutorialMarkdown.Validate(body));
    Assert.Null(TutorialMarkdown.Validate(body, draft: true));
  }

  [Theory]
  [InlineData("```tab\nid: 11111111-1111-1111-1111-111111111111\n---\n0.6.4\n```")]
  [InlineData("```tab\nunknown: enabled\n---\n0.6.4\n```")]
  [InlineData("```tab\ntempo: quarter = 60\n---\n0.6.4\n```")]
  [InlineData("```tab\nthumb-slap: yes\n---\n0.6.4\n```")]
  [InlineData("```tab\nthumb-slap: enabled\nthumb-slap: disabled\n---\n0.6.4\n```")]
  [InlineData("```tab\n0.6.4\n```")]
  [InlineData("```tab\n---\n \t\n```")]
  [InlineData("```tab\n---\n0.6.4")]
  [InlineData("```tab options\n---\n0.6.4\n```")]
  [InlineData("````tab\n---\n0.6.4\n````")]
  [InlineData("~~~tab\n---\n0.6.4\n~~~")]
  [InlineData("```Tab\n---\n0.6.4\n```")]
  public void Rejects_invalid_wrappers_but_preserves_invalid_drafts(string body)
  {
    Assert.NotNull(TutorialMarkdown.Validate(body));
    Assert.Null(TutorialMarkdown.Validate(body, draft: true));
  }

  [Fact]
  public void Bounds_draft_sources_without_requiring_valid_native_alphaTex()
  {
    static string Fence(string source) => $"```tab\n---\n{source}\n```";
    var source = new string('a', TutorialMarkdown.MaxTotalNotationLength - 2) + "😀";
    Assert.Null(TutorialMarkdown.Validate(Fence(source), draft: true));
    var oversized = Fence(source + "a");
    Assert.NotNull(TutorialMarkdown.Validate(oversized, draft: true));
    Assert.NotNull(TutorialMarkdown.Validate(Fence("0.6.4" + new string('\r', TutorialMarkdown.MaxNotationLength))));
    var aggregate = string.Join("\n", Enumerable.Repeat(Fence(new string('a', 2_500)), 4));
    Assert.Null(TutorialMarkdown.Validate(aggregate, draft: true));
    Assert.NotNull(TutorialMarkdown.Validate(aggregate + "\n" + Fence("a"), draft: true));
    var blocks = string.Join("\n", Enumerable.Repeat(Fence("0.6.4"), 20));
    Assert.Null(TutorialMarkdown.Validate(blocks));
    Assert.NotNull(TutorialMarkdown.Validate(blocks + "\n" + Fence("0.6.4")));
    Assert.NotNull(TutorialMarkdown.Validate(blocks + "\n" + Fence("0.6.4"), draft: true));
    Assert.Null(TutorialMarkdown.Validate(Fence("\\ro 0.6.1 | \\rc 2 0.6.1")));
    foreach (var repeated in new[]
    {
      "\\ro 0.6.1 | \\rc 100000000 0.6.1",
      "\\ro 0.6.1 | \\ro 0.6.1 | \\rc 200 0.6.1 | \\rc 200 0.6.1",
      "\\ro 0.6.64 *256 | \\rc 100 0.6.64 *256"
    })
    {
      Assert.Equal("The score exceeds the supported notation complexity.", TutorialMarkdown.Validate(Fence(repeated)));
      Assert.Null(TutorialMarkdown.Validate(Fence(repeated), draft: true));
    }
    foreach (var force in new[] { "0", "-0.5", "NaN", "Infinity", "0x1", "0.75junk" })
    {
      var invalidForce = $"```tab\nstretch-force: {force}\n---\n. 3.3.4\n```";
      Assert.NotNull(TutorialMarkdown.Validate(invalidForce));
      Assert.Null(TutorialMarkdown.Validate(invalidForce, draft: true));
    }
  }
}
