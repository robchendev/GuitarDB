using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class TutorialsController(TutorialService tutorials) : BaseApiController
{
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
}
