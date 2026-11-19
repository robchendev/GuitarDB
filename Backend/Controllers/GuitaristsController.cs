using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class GuitaristsController(IGuitaristService guitaristsService) : BaseApiController
{
  [Authorize(Policy = "RequireModeratorRole")]
  [HttpGet("revisions/{revisionId:int}/duplicate-candidates")]
  public async Task<IActionResult> GetDuplicateCandidates(int revisionId, [FromQuery] GuitaristSearchParams parameters)
    => (await guitaristsService.GetDuplicateCandidatesAsync(revisionId, parameters, Actor)).ToPagedActionResult(Response);
  [AllowAnonymous]
  [HttpGet]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetAll([FromQuery] GuitaristSearchParams guitaristParams)
    => (await guitaristsService.GetAllAsync(guitaristParams)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetById(int id)
    => (await guitaristsService.GetByIdAsync(id)).ToActionResult();

  [Authorize]
  [HttpPost("create")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> CreateInitialRevision(GuitaristCreateRevisionDto createGuitaristRevisionDto, [FromQuery] bool draft = false)
  {
    createGuitaristRevisionDto.SaveAsDraft = draft;
    return (await guitaristsService.CreateInitialRevisionAsync(createGuitaristRevisionDto, Actor)).ToActionResult();
  }

  [Authorize]
  [HttpPost("{id:int}/create-revision")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> CreateRevision(int id, GuitaristCreateRevisionDto createGuitaristRevision, [FromQuery] bool draft = false)
  {
    createGuitaristRevision.SaveAsDraft = draft;
    return (await guitaristsService.CreateRevisionAsync(id, createGuitaristRevision, Actor)).ToActionResult();
  }

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> Delete(int id)
    => (await guitaristsService.DeleteAsync(id)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{guitaristId:int}/revisions")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetRevisionExcerptsForPendingUpdates([FromQuery] RevisionParams revisionExcerptParams, int guitaristId)
    => (await guitaristsService.GetRevisionExcerptsAsync(revisionExcerptParams, guitaristId, Actor)).ToHistoryActionResult(Response, "Guitarist");

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpGet("revisions")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetRevisionExcerptsForPendingNew([FromQuery] RevisionParams revisionExcerptParams)
    => (await guitaristsService.GetNewRevisionExcerptsAsync(revisionExcerptParams, Actor)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetRevisionSnapshot(int revisionId)
    => (await guitaristsService.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [AllowAnonymous]
  [HttpPatch("revisions/{revisionId:int}/edit")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  [ProducesResponseType(409)]
  public async Task<IActionResult> UpdateRevision(int revisionId, GuitaristCreateRevisionDto createGuitaristRevision, [FromQuery] bool submit = false)
  {
    createGuitaristRevision.SubmitDraft = submit;
    return (await guitaristsService.UpdateRevisionAsync(revisionId, createGuitaristRevision, Actor)).ToActionResult();
  }

  [AllowAnonymous]
  [HttpGet("{guitaristId:int}/revisions/diff")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  public async Task<IActionResult> GetRevisionDiff([FromQuery] int revisionId1, [FromQuery] int revisionId2, int guitaristId)
    => (await guitaristsService.GetRevisionDiffAsync(revisionId1, revisionId2, guitaristId, Actor)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [HttpPost("revisions/{revisionId:int}/approve")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> ApproveCreateRevision(int revisionId, ConcurrencyDto revisionIterationDto)
    => (await guitaristsService.ApproveCreateRevisionAsync(revisionId, revisionIterationDto.RowVersion, Actor)).ToActionResult();

  [Authorize(Policy = "RequireModeratorRole")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  [HttpPost("{guitaristId:int}/revisions/{revisionId:int}/approve")]  // update guitarist
  public async Task<IActionResult> ApproveUpdateRevision(int guitaristId, int revisionId, ConcurrencyDto revisionIterationDto)
    => (await guitaristsService.ApproveUpdateRevisionAsync(guitaristId, revisionId, revisionIterationDto.RowVersion, Actor)).ToActionResult();
}
