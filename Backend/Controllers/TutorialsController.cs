using System.ComponentModel.DataAnnotations;
using System.Text.Json;
using Backend.Common;
using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class TutorialsController(TutorialService tutorials, DiscussionService discussions) : BaseApiController
{
  private DiscussionActor DiscussionActor => new(Actor.UserId, Actor.IsModerator);
  private static DiscussionTarget Target(int id) => new(id, false, true);
  [AllowAnonymous, HttpGet]
  public async Task<IActionResult> GetAll([FromQuery] TutorialSearchParams parameters)
    => (await tutorials.GetAllAsync(parameters, Actor)).ToPagedActionResult(Response);
  [AllowAnonymous, HttpGet("{id:int}")]
  public async Task<IActionResult> GetById(int id) => (await tutorials.GetByIdAsync(id, Actor)).ToActionResult();
  [Authorize, HttpPost, Consumes("application/json")]
  [RequestSizeLimit(1024 * 1024)]
  public async Task<IActionResult> Create(TutorialCreateRevisionDto input, [FromQuery] bool draft = false, CancellationToken ct = default)
  {
    input.SaveAsDraft = draft;
    return (await tutorials.CreateInitialRevisionAsync(input, Actor, ct: ct)).ToActionResult();
  }
  [Authorize, HttpPost("{id:int}/revisions"), Consumes("application/json")]
  [RequestSizeLimit(1024 * 1024)]
  public async Task<IActionResult> CreateRevision(int id, TutorialCreateRevisionDto input, [FromQuery] bool draft = false, CancellationToken ct = default)
  {
    input.SaveAsDraft = draft;
    return (await tutorials.CreateRevisionAsync(id, input, Actor, ct: ct)).ToActionResult();
  }
  [Authorize, HttpPatch("revisions/{revisionId:int}"), Consumes("application/json")]
  [RequestSizeLimit(1024 * 1024)]
  public async Task<IActionResult> UpdateRevision(int revisionId, TutorialCreateRevisionDto input, [FromQuery] bool submit = false, CancellationToken ct = default)
  {
    input.SubmitDraft = submit;
    return (await tutorials.UpdateRevisionAsync(revisionId, input, Actor, ct: ct)).ToActionResult();
  }

  [Authorize, HttpPost, Consumes("multipart/form-data")]
  [RequestSizeLimit(NotationScoreService.MaxRequestBytes)]
  [RequestFormLimits(MultipartBodyLengthLimit = NotationScoreService.MaxRequestBytes, ValueLengthLimit = 1024 * 1024)]
  public Task<IActionResult> CreateWithNotation([FromForm] string input, [FromQuery] bool draft = false, CancellationToken ct = default)
    => SaveWithNotation(input, null, null, draft, false, ct);

  [Authorize, HttpPost("{id:int}/revisions"), Consumes("multipart/form-data")]
  [RequestSizeLimit(NotationScoreService.MaxRequestBytes)]
  [RequestFormLimits(MultipartBodyLengthLimit = NotationScoreService.MaxRequestBytes, ValueLengthLimit = 1024 * 1024)]
  public Task<IActionResult> CreateRevisionWithNotation(int id, [FromForm] string input, [FromQuery] bool draft = false, CancellationToken ct = default)
    => SaveWithNotation(input, id, null, draft, false, ct);

  [Authorize, HttpPatch("revisions/{revisionId:int}"), Consumes("multipart/form-data")]
  [RequestSizeLimit(NotationScoreService.MaxRequestBytes)]
  [RequestFormLimits(MultipartBodyLengthLimit = NotationScoreService.MaxRequestBytes, ValueLengthLimit = 1024 * 1024)]
  public Task<IActionResult> UpdateRevisionWithNotation(int revisionId, [FromForm] string input, [FromQuery] bool submit = false, CancellationToken ct = default)
    => SaveWithNotation(input, null, revisionId, false, submit, ct);

  private async Task<IActionResult> SaveWithNotation(string json, int? entityId, int? revisionId,
    bool draft, bool submit, CancellationToken ct)
  {
    TutorialCreateRevisionDto? input;
    try { input = JsonSerializer.Deserialize<TutorialCreateRevisionDto>(json, new JsonSerializerOptions(JsonSerializerDefaults.Web)); }
    catch (JsonException) { return BadRequest("Invalid tutorial input."); }
    if (input == null || !TryValidateModel(input)) return BadRequest(ModelState);
    input.SaveAsDraft = draft;
    input.SubmitDraft = submit;
    var files = Request.Form.Files.ToArray();
    var result = revisionId is int revision
      ? await tutorials.UpdateRevisionAsync(revision, input, Actor, files, ct)
      : entityId is int entity
        ? await tutorials.CreateRevisionAsync(entity, input, Actor, files, ct)
        : await tutorials.CreateInitialRevisionAsync(input, Actor, files, ct);
    return result.ToActionResult();
  }
  [AllowAnonymous, HttpGet("{id:int}/revisions")]
  public async Task<IActionResult> History(int id, [FromQuery] RevisionParams parameters)
    => (await tutorials.GetRevisionExcerptsAsync(parameters, id, Actor)).ToHistoryActionResult(Response, "Tutorial");
  [AllowAnonymous, HttpGet("revisions/{revisionId:int}")]
  public async Task<IActionResult> Snapshot(int revisionId)
    => (await tutorials.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();
  [AllowAnonymous, HttpGet("{id:int}/revisions/diff")]
  public async Task<IActionResult> Diff(int id, int revisionId1, int revisionId2)
    => (await tutorials.GetRevisionDiffAsync(revisionId1, revisionId2, id, Actor)).ToActionResult();
  [Authorize(Policy = "RequireAdminRole"), HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id) => (await tutorials.DeleteAsync(id)).ToActionResult();
  [Authorize, HttpPut("{id:int}/like")]
  public async Task<IActionResult> Like(int id) => (await tutorials.SetLikeAsync(id, true, Actor)).ToActionResult();
  [Authorize, HttpDelete("{id:int}/like")]
  public async Task<IActionResult> Unlike(int id) => (await tutorials.SetLikeAsync(id, false, Actor)).ToActionResult();

  [AllowAnonymous, HttpGet("{id:int}/comments")]
  public async Task<IActionResult> Comments(int id, [Range(1, int.MaxValue)] int page = 1,
    [Range(1, int.MaxValue)] int? post = null, CancellationToken ct = default)
    => (await discussions.GetPostsAsync(Target(id), page, post, DiscussionActor, ct)).ToActionResult();
  [Authorize, HttpPost("{id:int}/comments")]
  public async Task<IActionResult> Reply(int id, DiscussionReplyInput input, CancellationToken ct)
    => (await discussions.ReplyAsync(Target(id), input, DiscussionActor, ct)).ToActionResult();
  [Authorize, HttpPatch("{id:int}/comments/{postId:int}")]
  public async Task<IActionResult> EditComment(int id, int postId, DiscussionEditInput input, CancellationToken ct)
    => (await discussions.EditAsync(Target(id), postId, input, DiscussionActor, ct)).ToActionResult();
  [Authorize(Policy = "RequireModeratorRole"), HttpPut("{id:int}/comments/{postId:int}/visibility")]
  public async Task<IActionResult> CommentVisibility(int id, int postId, DiscussionVisibilityInput input, CancellationToken ct)
    => (await discussions.SetVisibilityAsync(Target(id), postId, input.IsHidden, DiscussionActor, ct)).ToActionResult();
  [Authorize(Policy = "RequireModeratorRole"), HttpDelete("{id:int}/comments/{postId:int}")]
  public async Task<IActionResult> DeleteComment(int id, int postId, CancellationToken ct)
    => (await discussions.DeleteAsync(Target(id), postId, DiscussionActor, ct)).ToActionResult();
}
