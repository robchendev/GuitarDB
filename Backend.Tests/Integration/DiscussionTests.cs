using System.Net;
using System.Net.Http.Json;
using Backend.DTOs;

namespace Backend.Tests.Integration;

public sealed class DiscussionTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;

  [Fact]
  public async Task Moderation_preserves_hidden_permalinks_and_rejects_stale_edits()
  {
    using var author = await Member();
    using var member = await Member("Member");
    using var moderator = await Member("Moderator", "Moderator");
    var (threadId, posts) = await StartThread(author);
    foreach (var board in new[] { "general", "guitars" })
      Assert.Equal(threadId, Assert.Single(await Read<ForumTopicDto[]>(await Anonymous.GetAsync($"/api/forums/threads?board={board}", Ct))).Id);

    await Status(await Anonymous.PostAsJsonAsync(posts, new { body = "Guest reply" }, Ct), HttpStatusCode.Unauthorized);
    var id = await Reply(author, posts, "Original reply");
    var stale = await Post(Anonymous, posts, id);
    var url = $"{posts}/{id}";
    await Status(await member.PutAsJsonAsync(url, new { body = "Unauthorized edit", stale.EditedAt }, Ct), HttpStatusCode.Forbidden);
    await Status(await author.PutAsJsonAsync($"{url}/visibility", new { isHidden = true }, Ct), HttpStatusCode.Forbidden);
    await Status(await moderator.PutAsJsonAsync(url, new { body = "Corrected reply", stale.EditedAt }, Ct), HttpStatusCode.NoContent);
    await Status(await author.PutAsJsonAsync(url, new { body = "Stale edit", stale.EditedAt }, Ct), HttpStatusCode.Conflict);
    Assert.Equal("Corrected reply", (await Post(Anonymous, posts, id)).Body);

    await Status(await moderator.PutAsJsonAsync($"{url}/visibility", new { isHidden = true }, Ct), HttpStatusCode.NoContent);
    var hidden = await Post(Anonymous, posts, id);
    Assert.True(hidden.IsHidden);
    Assert.Equal(stale.Number, hidden.Number);
    Assert.Null(hidden.AuthorName);
    Assert.Null(hidden.Body);
    Assert.Equal("Corrected reply", (await Post(moderator, posts, id)).Body);

    await Status(await moderator.PutAsJsonAsync($"{url}/visibility", new { isHidden = false }, Ct), HttpStatusCode.NoContent);
    var restored = await Post(Anonymous, posts, id);
    Assert.Equal("Author", restored.AuthorName);
    Assert.Equal("Corrected reply", restored.Body);
    await Status(await moderator.DeleteAsync(url, Ct), HttpStatusCode.NoContent);
    await Status(await Anonymous.GetAsync($"{posts}?post={id}", Ct), HttpStatusCode.NotFound);
  }

  [Fact]
  public async Task Follow_and_mention_share_an_alert_and_bulk_read_skips_hidden_posts_and_other_users()
  {
    using var author = await Member();
    using var follower = await Member("Follower");
    using var moderator = await Member("Moderator", "Moderator");
    var (threadId, posts) = await StartThread(author);
    var subscription = $"/api/forums/threads/{threadId}/subscription";

    await Status(await follower.PutAsync(subscription, null, Ct), HttpStatusCode.NoContent);
    var hiddenId = await Reply(author, posts, "Hi @Follower and @follower and @Moderator.");
    var combined = Assert.Single((await Inbox(follower)).Items);
    Assert.Equal(hiddenId, combined.PostId);
    Assert.True(combined.Mentioned && combined.Followed);
    await Status(await moderator.PutAsJsonAsync($"{posts}/{hiddenId}/visibility", new { isHidden = true }, Ct), HttpStatusCode.NoContent);
    for (var i = 0; i < 26; i++)
      await Reply(author, posts, $"Followed reply {i}");

    var page = await Inbox(follower);
    Assert.Equal(25, page.Items.Count);
    Assert.NotNull(page.NextCursor);
    var last = Assert.Single((await Inbox(follower, $"&before={page.NextCursor}")).Items);
    var permalink = await Read<DiscussionPageDto>(await Anonymous.GetAsync($"{posts}?post={page.Items[0].PostId}", Ct));
    Assert.Equal(2, permalink.Page);
    Assert.Contains(permalink.Posts, post => post.Id == page.Items[0].PostId);

    await Status(await follower.PatchAsJsonAsync("/api/notifications", new { isRead = true }, Ct), HttpStatusCode.NoContent);
    Assert.Empty((await Inbox(follower)).Items);
    Assert.Contains((await Read<DiscussionInboxDto>(await follower.GetAsync($"/api/notifications?before={page.NextCursor}", Ct))).Items,
      item => item.Id == last.Id && item.ReadAt != null);

    await Status(await moderator.PutAsJsonAsync($"{posts}/{hiddenId}/visibility", new { isHidden = false }, Ct), HttpStatusCode.NoContent);
    Assert.Equal(hiddenId, Assert.Single((await Inbox(follower)).Items).PostId);
    Assert.Equal(hiddenId, Assert.Single((await Inbox(moderator)).Items).PostId);

    await Status(await follower.DeleteAsync(subscription, Ct), HttpStatusCode.NoContent);
    await Reply(author, posts, "No longer followed");
    Assert.Equal(hiddenId, Assert.Single((await Inbox(follower)).Items).PostId);
  }

  private static async Task<(int Id, string Posts)> StartThread(HttpClient author)
  {
    var thread = await Read<DiscussionPostLinkDto>(await author.PostAsJsonAsync("/api/forums/threads",
      new { title = "Setup", body = "Opening post", boards = new[] { "general", "guitars" } }, Ct), HttpStatusCode.Created);
    return (thread.Id, $"/api/forums/threads/{thread.Id}/posts");
  }

  private static async Task<int> Reply(HttpClient author, string posts, string body)
    => (await Read<DiscussionPostLinkDto>(await author.PostAsJsonAsync(posts, new { body }, Ct), HttpStatusCode.Created)).Id;

  private static async Task<DiscussionPostDto> Post(HttpClient reader, string posts, int id)
    => Assert.Single((await Read<DiscussionPageDto>(await reader.GetAsync($"{posts}?post={id}", Ct))).Posts, post => post.Id == id);

  private static async Task<DiscussionInboxDto> Inbox(HttpClient recipient, string query = "")
    => await Read<DiscussionInboxDto>(await recipient.GetAsync($"/api/notifications?unreadOnly=true{query}", Ct));
}
