using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class RevisionsController(IRevisionService revisions) : BaseApiController
{
  [Authorize(Policy = "RequireModeratorRole")]
  [HttpGet("{revisionId:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetRevisionMetadata(int revisionId)
    => (await revisions.GetRevisionMetadataAsync(revisionId, Actor)).ToActionResult();

  [Authorize]
  [HttpGet("drafts")]
  public async Task<IActionResult> GetDrafts([FromQuery] RevisionParams parameters)
    => (await revisions.GetDraftsAsync(parameters, Actor)).ToPagedActionResult(Response);

  [Authorize]
  [HttpDelete("{id:int}/draft")]
  public async Task<IActionResult> DiscardDraft(int id, ConcurrencyDto request)
  {
    var result = await revisions.DiscardDraftAsync(id, request.RowVersion, Actor);
    return result.IsSuccess ? NoContent() : result.ToActionResult();
  }

  [Authorize]
  [HttpGet("/api/users/{userId:int}/revisions")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  public async Task<IActionResult> GetUserRevisionMetadatas([FromQuery] UserRevisionParams userRevisionParams, int userId)
    => (await revisions.GetUserRevisionMetadatasAsync(userId, userRevisionParams, Actor)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpGet("pending")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  public async Task<IActionResult> GetPendingRevisionMetadatas([FromQuery] PendingRevisionParams revisionParams)
    => (await revisions.GetPendingRevisionMetadatasAsync(revisionParams)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpGet("approved")]
  [ProducesResponseType(200)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  public async Task<IActionResult> GetApprovedRevisionMetadatas([FromQuery] RevisionParams revisionParams)
    => (await revisions.GetApprovedRevisionMetadatasAsync(revisionParams, Actor)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("committed/{userId:int}")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetCommittedRevisionMetadatas([FromQuery] RevisionParams revisionParams, int userId)
    => (await revisions.GetCommittedRevisionMetadatasAsync(revisionParams, userId)).ToPagedActionResult(Response);

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpPost("{id:int}/reject")]
  [ProducesResponseType(204)]
  [ProducesResponseType(404)]
  [ProducesResponseType(403)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> RejectRevisionMetadata(int id, ConcurrencyDto request)
  {
    var result = await revisions.RejectAsync(id, request.RowVersion, Actor);
    return result.IsSuccess ? NoContent() : result.ToActionResult();
  }
}
