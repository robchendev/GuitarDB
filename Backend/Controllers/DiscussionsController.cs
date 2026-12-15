using System.ComponentModel.DataAnnotations;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api")]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class DiscussionsController(DiscussionService discussions) : ControllerBase
{
  private const string ThreadResource = "forums/threads/{threadId:int}";
  private const string ReviewResource = "reviews/{reviewId:int}";
  private const string ThreadPosts = ThreadResource + "/posts";
  private const string ReviewComments = ReviewResource + "/comments";
  private DiscussionActor Actor => new(UserClaimsUtils.GetUserIdOrNull(User), ApplicationRoles.CanModerate(User));
  private static DiscussionTarget Target(int? threadId, int? reviewId)
    => reviewId is int review ? new(review, true) : new(threadId!.Value, false);

  [HttpGet("forums/boards")]
  public IReadOnlyList<ForumBoardDto> Boards() => discussions.Boards;

  [HttpGet("forums/threads")]
  public async Task<IActionResult> Topics(string? board, [FromQuery] ForumTopicParams parameters, CancellationToken ct)
    => (await discussions.GetTopicsAsync(board, parameters.Page, parameters.PageSize, Actor, ct)).ToPagedActionResult(Response);

  [HttpGet("forums/threads/{id:int}")]
  public async Task<IActionResult> Thread(int id, CancellationToken ct)
    => (await discussions.GetThreadAsync(id, Actor, ct)).ToActionResult();

  [Authorize]
  [HttpPost("forums/threads")]
  public async Task<IActionResult> StartThread(ForumThreadInput input, CancellationToken ct)
    => (await discussions.StartThreadAsync(input, Actor, ct)).ToActionResult();

  [HttpGet(ThreadPosts)]
  [HttpGet(ReviewComments)]
  public async Task<IActionResult> Posts([FromRoute] int? threadId, [FromRoute] int? reviewId,
    [Range(1, int.MaxValue)] int page = 1, [Range(1, int.MaxValue)] int? post = null, CancellationToken ct = default)
    => (await discussions.GetPostsAsync(Target(threadId, reviewId), page, post, Actor, ct)).ToActionResult();

  [Authorize]
  [HttpPost(ThreadPosts)]
  [HttpPost(ReviewComments)]
  public async Task<IActionResult> Reply([FromRoute] int? threadId, [FromRoute] int? reviewId, DiscussionReplyInput input, CancellationToken ct)
    => (await discussions.ReplyAsync(Target(threadId, reviewId), input, Actor, ct)).ToActionResult();

  [Authorize]
  [HttpPut(ThreadResource + "/subscription")]
  [HttpPut(ReviewResource + "/subscription")]
  public async Task<IActionResult> Follow([FromRoute] int? threadId, [FromRoute] int? reviewId, CancellationToken ct)
    => (await discussions.SetFollowingAsync(Target(threadId, reviewId), Actor, true, ct)).ToActionResult();

  [Authorize]
  [HttpDelete(ThreadResource + "/subscription")]
  [HttpDelete(ReviewResource + "/subscription")]
  public async Task<IActionResult> Unfollow([FromRoute] int? threadId, [FromRoute] int? reviewId, CancellationToken ct)
    => (await discussions.SetFollowingAsync(Target(threadId, reviewId), Actor, false, ct)).ToActionResult();

  [Authorize]
  [HttpPut(ThreadPosts + "/{postId:int}")]
  [HttpPut(ReviewComments + "/{postId:int}")]
  public async Task<IActionResult> Edit([FromRoute] int? threadId, [FromRoute] int? reviewId, int postId, DiscussionEditInput input, CancellationToken ct)
    => (await discussions.EditAsync(Target(threadId, reviewId), postId, input, Actor, ct)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpPut(ThreadPosts + "/{postId:int}/visibility")]
  [HttpPut(ReviewComments + "/{postId:int}/visibility")]
  public async Task<IActionResult> SetVisibility([FromRoute] int? threadId, [FromRoute] int? reviewId, int postId,
    DiscussionVisibilityInput input, CancellationToken ct)
    => (await discussions.SetVisibilityAsync(Target(threadId, reviewId), postId, input.IsHidden, Actor, ct)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpDelete(ThreadPosts + "/{postId:int}")]
  [HttpDelete(ReviewComments + "/{postId:int}")]
  public async Task<IActionResult> Delete([FromRoute] int? threadId, [FromRoute] int? reviewId, int postId, CancellationToken ct)
    => (await discussions.DeleteAsync(Target(threadId, reviewId), postId, Actor, ct)).ToActionResult();
}

public sealed class ForumTopicParams : PaginationParams;
