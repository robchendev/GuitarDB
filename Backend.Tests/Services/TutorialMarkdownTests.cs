using Backend.Common;

namespace Backend.Tests.Services;

public class TutorialMarkdownTests
{
  [Theory]
  [InlineData("```tab\nid: 11111111-1111-1111-1111-111111111111\n```", 0)]
  [InlineData("```Tab\r\nid: 11111111-1111-1111-1111-111111111111\r\n```", 0)]
  [InlineData("> ```tab\n> id: 11111111-1111-1111-1111-111111111111\n> ```", 2)]
  [InlineData("```tab\nid: not-an-id\n```", 24)]
  public void Prose_length_excludes_only_recognized_fenced_references(string body, int expected)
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
    => Assert.False(string.IsNullOrWhiteSpace(TutorialMarkdown.Validate(body)));
}
