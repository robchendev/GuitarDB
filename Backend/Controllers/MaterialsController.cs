using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class MaterialsController(MaterialService materials) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet]
  public async Task<IActionResult> GetAll([FromQuery] EntityDirectoryParams parameters)
    => (await materials.GetAllAsync(parameters)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  public async Task<IActionResult> GetById(int id)
    => (await materials.GetByIdAsync(id)).ToActionResult();

  [Authorize]
  [HttpPost]
  public async Task<IActionResult> Create(MaterialCreateRevisionDto input, [FromQuery] bool draft = false)
  {
    input.SaveAsDraft = draft;
    return (await materials.CreateRevisionAsync(null, input, Actor)).ToActionResult();
  }

  [Authorize]
  [HttpPost("{id:int}/revisions")]
  public async Task<IActionResult> CreateRevision(int id, MaterialCreateRevisionDto input, [FromQuery] bool draft = false)
  {
    input.SaveAsDraft = draft;
    return (await materials.CreateRevisionAsync(id, input, Actor)).ToActionResult();
  }

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await materials.DeleteAsync(id)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions")]
  public async Task<IActionResult> GetHistory(int id, [FromQuery] RevisionParams parameters)
    => (await materials.GetRevisionHistoryAsync(id, parameters)).ToHistoryActionResult(Response, "Material", encodeName: true);

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  public async Task<IActionResult> GetRevision(int revisionId)
    => (await materials.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [Authorize]
  [HttpPatch("revisions/{revisionId:int}")]
  public async Task<IActionResult> UpdateRevision(int revisionId, MaterialCreateRevisionDto input, [FromQuery] bool submit = false)
  {
    input.SubmitDraft = submit;
    return (await materials.UpdateRevisionAsync(revisionId, input, Actor)).ToActionResult();
  }

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions/diff")]
  public async Task<IActionResult> GetDiff(int id, [FromQuery] int revisionId1, [FromQuery] int revisionId2)
    => (await materials.GetRevisionDiffAsync(id, revisionId1, revisionId2, Actor)).ToActionResult();
}
