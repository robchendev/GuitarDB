using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Route("api/tuner-machine-heads")]
public class TunerMachineHeadsController(ITunerMachineHeadService tuners) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet]
  public async Task<IActionResult> GetAll([FromQuery] TunerMachineHeadSearchParams parameters)
    => (await tuners.GetAllAsync(parameters)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  public async Task<IActionResult> GetById(int id)
    => (await tuners.GetByIdAsync(id)).ToActionResult();

  [Authorize]
  [HttpPost]
  public async Task<IActionResult> CreateInitialRevision(TunerMachineHeadCreateRevisionDto input, [FromQuery] bool draft = false)
  {
    input.SaveAsDraft = draft;
    return (await tuners.CreateRevisionAsync(null, input, Actor)).ToActionResult();
  }

  [Authorize]
  [HttpPost("{id:int}/revisions")]
  public async Task<IActionResult> CreateRevision(int id, TunerMachineHeadCreateRevisionDto input, [FromQuery] bool draft = false)
  {
    input.SaveAsDraft = draft;
    return (await tuners.CreateRevisionAsync(id, input, Actor)).ToActionResult();
  }

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await tuners.DeleteAsync(id)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions")]
  public async Task<IActionResult> GetRevisionHistory(int id, [FromQuery] RevisionParams parameters)
    => (await tuners.GetRevisionExcerptsAsync(parameters, id)).ToHistoryActionResult(Response, "Tuner-Machine-Head", encodeName: true);

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  public async Task<IActionResult> GetRevisionSnapshot(int revisionId)
    => (await tuners.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [Authorize]
  [HttpPatch("revisions/{revisionId:int}")]
  public async Task<IActionResult> UpdateRevision(int revisionId, TunerMachineHeadCreateRevisionDto input, [FromQuery] bool submit = false)
  {
    input.SubmitDraft = submit;
    return (await tuners.UpdateRevisionAsync(revisionId, input, Actor)).ToActionResult();
  }

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions/diff")]
  public async Task<IActionResult> GetRevisionDiff(int id, [FromQuery] int revisionId1, [FromQuery] int revisionId2)
    => (await tuners.GetRevisionDiffAsync(revisionId1, revisionId2, id, Actor)).ToActionResult();
}
