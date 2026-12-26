using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Route("api/material-construction-grades")]
public class MaterialConstructionGradesController(MaterialConstructionGradeService materials) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet]
  public async Task<IActionResult> GetAll([FromQuery] EntityDirectoryParams parameters)
    => (await materials.GetAllAsync(parameters)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  public async Task<IActionResult> GetById(int id)
    => (await materials.GetByIdAsync(id)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPost]
  public async Task<IActionResult> Create(MaterialInput input)
    => (await materials.SaveAsync(null, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpPut("{id:int}")]
  public async Task<IActionResult> Update(int id, MaterialInput input)
    => (await materials.SaveAsync(id, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await materials.DeleteAsync(id, Actor)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions")]
  public async Task<IActionResult> GetHistory(int id, [FromQuery] RevisionParams parameters)
    => (await materials.GetRevisionHistoryAsync(id, parameters)).ToHistoryActionResult(Response, "Material-Construction-Grade", encodeName: true);

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  public async Task<IActionResult> GetRevision(int revisionId)
    => (await materials.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{id:int}/revisions/diff")]
  public async Task<IActionResult> GetDiff(int id, [FromQuery] int revisionId1, [FromQuery] int revisionId2)
    => (await materials.GetRevisionDiffAsync(id, revisionId1, revisionId2, Actor)).ToActionResult();
}
