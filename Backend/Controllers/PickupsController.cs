using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class PickupsController(IPickupService pickups) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet]
  public async Task<IActionResult> GetAll([FromQuery] EntityDirectoryParams parameters)
    => (await pickups.GetAllAsync(parameters)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  public async Task<IActionResult> GetById(int id)
    => (await pickups.GetByIdAsync(id)).ToActionResult();

  [Authorize]
  [HttpPost("create")]
  public async Task<IActionResult> CreateInitialRevision(PickupCreateRevisionDto input, [FromQuery] bool draft = false)
  {
    input.SaveAsDraft = draft;
    return (await pickups.CreateRevisionAsync(null, input, Actor)).ToActionResult();
  }

  [Authorize]
  [HttpPost("{id:int}/create-revision")]
  public async Task<IActionResult> CreateRevision(int id, PickupCreateRevisionDto input, [FromQuery] bool draft = false)
  {
    input.SaveAsDraft = draft;
    return (await pickups.CreateRevisionAsync(id, input, Actor)).ToActionResult();
  }

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await pickups.DeleteAsync(id)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions")]
  public async Task<IActionResult> GetRevisionHistory(int id, [FromQuery] RevisionParams parameters)
    => (await pickups.GetRevisionExcerptsAsync(parameters, id)).ToHistoryActionResult(Response, "Pickup");

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  public async Task<IActionResult> GetRevisionSnapshot(int revisionId)
    => (await pickups.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [Authorize]
  [HttpPatch("revisions/{revisionId:int}/edit")]
  public async Task<IActionResult> UpdateRevision(int revisionId, PickupCreateRevisionDto input, [FromQuery] bool submit = false)
  {
    input.SubmitDraft = submit;
    return (await pickups.UpdateRevisionAsync(revisionId, input, Actor)).ToActionResult();
  }

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions/diff")]
  public async Task<IActionResult> GetRevisionDiff(int id, [FromQuery] int revisionId1, [FromQuery] int revisionId2)
    => (await pickups.GetRevisionDiffAsync(revisionId1, revisionId2, id, Actor)).ToActionResult();
}
