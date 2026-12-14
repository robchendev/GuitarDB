using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class RevisionsController(IRevisionService revisions) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet("recent")]
  [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
  public async Task<IActionResult> Recent([FromQuery] RecentChangeParams parameters)
    => (await revisions.GetRecentChangesAsync(parameters, Actor)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpPost("{id:int}/reviewed")]
  public async Task<IActionResult> Review(int id, ConcurrencyDto input)
    => (await revisions.MarkReviewedAsync(id, input.RowVersion, Actor)).ToActionResult();

  [Authorize]
  [HttpGet("drafts")]
  public async Task<IActionResult> GetDrafts([FromQuery] RevisionParams parameters)
    => (await revisions.GetDraftsAsync(parameters, Actor)).ToPagedActionResult(Response);

  [Authorize]
  [HttpDelete("{id:int}/draft")]
  public async Task<IActionResult> DiscardDraft(int id, ConcurrencyDto input)
  {
    var result = await revisions.DiscardDraftAsync(id, input.RowVersion, Actor);
    return result.IsSuccess ? NoContent() : result.ToActionResult();
  }

  [Authorize]
  [HttpGet("/api/users/{userId:int}/revisions")]
  public async Task<IActionResult> UserRevisions(int userId, [FromQuery] UserRevisionParams parameters)
    => (await revisions.GetUserRevisionMetadatasAsync(userId, parameters, Actor)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("committed/{userId:int}")]
  public async Task<IActionResult> Contributions(int userId, [FromQuery] RevisionParams parameters)
    => (await revisions.GetCommittedRevisionMetadatasAsync(parameters, userId)).ToPagedActionResult(Response);
}
