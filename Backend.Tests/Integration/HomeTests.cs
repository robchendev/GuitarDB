using System.Net;
using System.Net.Http.Json;
using Backend.DTOs;
using Backend.Enums;
using Backend.Repository;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests.Integration;

public sealed class HomeTests : ApiTest
{
  private static CancellationToken Ct => TestContext.Current.CancellationToken;

  [Fact]
  public async Task Empty_database_returns_empty_homepage_feeds()
  {
    var home = await Read<HomeDto>(await Anonymous.GetAsync("/api/home", Ct));

    Assert.Empty(home.RecentChanges);
    Assert.Empty(home.RecentReviews);
    Assert.Empty(home.RecentDiscussions);
  }

  [Fact]
  public async Task Home_returns_recent_feeds_respecting_visibility_and_excerpt_limits()
  {
    using var author = await Member("Author");
    using var secondMember = await Member("Reviewer");
    using var moderator = await Member("Moderator", "Moderator");

    var guitar = await Submit(author, "guitars", new
    {
      guitarType = (int)GuitarType.Acoustic,
      name = "Martin 000-18",
      comment = "Initial guitar"
    });
    var guitarId = guitar.GetProperty("guitarId").GetInt32();

    await Status(await author.PostAsJsonAsync("/api/guitars?draft=true", new
    {
      guitarType = (int)GuitarType.Acoustic,
      name = "Unpublished Draft Guitar",
      comment = "Draft only"
    }, Ct), HttpStatusCode.OK);

    var longReviewText = new string('a', GuitarReviewExcerptDto.ExcerptLength + 25);
    await Status(await author.PutAsJsonAsync($"/api/guitars/{guitarId}/sound-profiles/mine/review",
      new { review = longReviewText }, Ct), HttpStatusCode.OK);
    await Status(await secondMember.PutAsJsonAsync($"/api/guitars/{guitarId}/sound-profiles/mine/review",
      new { review = "Hidden review text" }, Ct), HttpStatusCode.OK);

    int hiddenReviewUserId = 0;
    uint hiddenReviewRowVersion = 0;
    await InDatabase(async db =>
    {
      var review = await db.GuitarReviews
        .Where(r => r.GuitarId == guitarId && r.Review == "Hidden review text")
        .Select(r => new { r.UserId, r.RowVersion })
        .SingleAsync(Ct);
      hiddenReviewUserId = review.UserId;
      hiddenReviewRowVersion = review.RowVersion;
    });
    await Status(await moderator.PutAsJsonAsync($"/api/moderation/reviews/{guitarId}/{hiddenReviewUserId}",
      new { isHidden = true, rowVersion = hiddenReviewRowVersion }, Ct), HttpStatusCode.OK);

    var publicThread = await Read<DiscussionPostLinkDto>(await author.PostAsJsonAsync("/api/forums/threads",
      new { title = "Public discussion", body = "Hello forum", boards = new[] { "general" } }, Ct), HttpStatusCode.Created);
    var hiddenThread = await Read<DiscussionPostLinkDto>(await author.PostAsJsonAsync("/api/forums/threads",
      new { title = "Hidden discussion", body = "Will be hidden", boards = new[] { "guitars" } }, Ct), HttpStatusCode.Created);
    var hiddenThreadFirstPost = await Read<DiscussionPageDto>(await moderator.GetAsync($"/api/forums/threads/{hiddenThread.Id}/posts", Ct));
    await Status(await moderator.PutAsJsonAsync(
      $"/api/forums/threads/{hiddenThread.Id}/posts/{hiddenThreadFirstPost.Posts[0].Id}/visibility",
      new { isHidden = true }, Ct), HttpStatusCode.NoContent);

    var anonymousHome = await Read<HomeDto>(await Anonymous.GetAsync("/api/home", Ct));

    var change = Assert.Single(anonymousHome.RecentChanges);
    Assert.Equal("Guitar", change.EntityType);
    Assert.Equal(guitarId, change.EntityId);
    Assert.Equal("Martin 000-18", change.EntityName);
    Assert.Equal("Author", change.AuthorUsername);

    var publicReview = Assert.Single(anonymousHome.RecentReviews);
    Assert.Equal(guitarId, publicReview.GuitarId);
    Assert.Equal("Martin 000-18", publicReview.GuitarName);
    Assert.Equal("Author", publicReview.Username);
    Assert.Equal(GuitarReviewExcerptDto.ExcerptLength, publicReview.Excerpt.Length);
    Assert.True(publicReview.HasMore);
    Assert.Null(publicReview.IsHidden);

    var visibleDiscussion = Assert.Single(anonymousHome.RecentDiscussions);
    Assert.Equal(publicThread.Id, visibleDiscussion.Id);
    Assert.Equal("Public discussion", visibleDiscussion.Title);
    Assert.Equal(["general"], visibleDiscussion.Boards);
    Assert.Equal(0, visibleDiscussion.ReplyCount);
    Assert.Equal("Author", visibleDiscussion.LastAuthorUsername);

    var moderatorHome = await Read<HomeDto>(await moderator.GetAsync("/api/home", Ct));

    Assert.Equal(2, moderatorHome.RecentReviews.Count);
    Assert.Contains(moderatorHome.RecentReviews, r => r.Username == "Reviewer" && r.IsHidden == true);
    Assert.Equal(2, moderatorHome.RecentDiscussions.Count);
    Assert.Contains(moderatorHome.RecentDiscussions, d => d.Id == hiddenThread.Id && d.IsHidden);
  }

  [Fact]
  public async Task Home_caps_recent_changes_at_configured_limit()
  {
    using var author = await Member("BulkAuthor");

    for (var i = 0; i < HomeRepository.RecentChangesLimit + 2; i++)
    {
      await Submit(author, "brands", new
      {
        name = $"Brand {i:D2}",
        comment = $"Create brand {i}"
      });
    }

    var home = await Read<HomeDto>(await Anonymous.GetAsync("/api/home", Ct));
    Assert.Equal(HomeRepository.RecentChangesLimit, home.RecentChanges.Count);
  }
}
