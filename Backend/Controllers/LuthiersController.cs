using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class LuthiersController(ILuthierService luthiersService) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet("lookup")]
  public async Task<IActionResult> Lookup([FromQuery] LuthierSearchParams parameters)
    => Ok(await luthiersService.LookupAsync(parameters, Actor.UserId));

  [AllowAnonymous]
  [HttpGet]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetAll([FromQuery] LuthierSearchParams luthierParams)
    => (await luthiersService.GetAllAsync(luthierParams)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetById(int id)
    => (await luthiersService.GetByIdAsync(id)).ToActionResult();

  [Authorize]
  [HttpPost("create")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> CreateInitialRevision(LuthierCreateRevisionDto createLuthierRevisionDto, [FromQuery] bool draft = false)
  {
    createLuthierRevisionDto.SaveAsDraft = draft;
    return (await luthiersService.CreateInitialRevisionAsync(createLuthierRevisionDto, Actor)).ToActionResult();
  }

  [Authorize]
  [HttpPost("{id:int}/create-revision")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> CreateRevision(int id, LuthierCreateRevisionDto createLuthierRevision, [FromQuery] bool draft = false)
  {
    createLuthierRevision.SaveAsDraft = draft;
    return (await luthiersService.CreateRevisionAsync(id, createLuthierRevision, Actor)).ToActionResult();
  }

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> Delete(int id)
    => (await luthiersService.DeleteAsync(id)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{luthierId:int}/revisions")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetRevisionExcerptsForPendingUpdates([FromQuery] RevisionParams revisionExcerptParams, int luthierId)
    => (await luthiersService.GetRevisionExcerptsAsync(revisionExcerptParams, luthierId, Actor)).ToHistoryActionResult(Response, "Luthier");

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpGet("revisions")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetRevisionExcerptsForPendingNew([FromQuery] RevisionParams revisionExcerptParams)
    => (await luthiersService.GetNewRevisionExcerptsAsync(revisionExcerptParams, Actor)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetRevisionSnapshot(int revisionId)
    => (await luthiersService.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [AllowAnonymous]
  [HttpPatch("revisions/{revisionId:int}/edit")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  [ProducesResponseType(409)]
  public async Task<IActionResult> UpdateRevision(int revisionId, LuthierCreateRevisionDto createLuthierRevision, [FromQuery] bool submit = false)
  {
    createLuthierRevision.SubmitDraft = submit;
    return (await luthiersService.UpdateRevisionAsync(revisionId, createLuthierRevision, Actor)).ToActionResult();
  }

  [AllowAnonymous]
  [HttpGet("{luthierId:int}/revisions/diff")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  public async Task<IActionResult> GetRevisionDiff([FromQuery] int revisionId1, [FromQuery] int revisionId2, int luthierId)
    => (await luthiersService.GetRevisionDiffAsync(revisionId1, revisionId2, luthierId, Actor)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpPost("revisions/{revisionId:int}/approve")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> ApproveCreateRevision(int revisionId, ConcurrencyDto revisionIterationDto)
    => (await luthiersService.ApproveCreateRevisionAsync(revisionId, revisionIterationDto.RowVersion, Actor)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  [HttpPost("{luthierId:int}/revisions/{revisionId:int}/approve")]  // update luthier
  public async Task<IActionResult> ApproveUpdateRevision(int luthierId, int revisionId, ConcurrencyDto revisionIterationDto)
    => (await luthiersService.ApproveUpdateRevisionAsync(luthierId, revisionId, revisionIterationDto.RowVersion, Actor)).ToActionResult();
}
