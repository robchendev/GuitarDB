using Backend.Common.Params;
using Backend.DTOs;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class GuitarsController(IGuitarService guitarsService) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet("lookup")]
  public async Task<IActionResult> Lookup([FromQuery] EntityDirectoryParams parameters)
    => Ok(await guitarsService.LookupAsync(parameters));

  [AllowAnonymous]
  [HttpGet("specifications")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetSpecificationOptions()
    => Ok(await guitarsService.GetSpecificationOptionsAsync());

  [AllowAnonymous]
  [HttpGet]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetAll([FromQuery] GuitarSearchParams guitarParams)
    => (await guitarsService.GetAllAsync(guitarParams)).ToPagedActionResult(Response);

  [AllowAnonymous]
  [HttpGet("{id:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetById(int id)
    => (await guitarsService.GetByIdAsync(id)).ToActionResult();

  [Authorize]
  [HttpPost("create")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> CreateInitialRevision(GuitarCreateRevisionDto createGuitarRevisionDto, [FromQuery] bool draft = false)
  {
    createGuitarRevisionDto.SaveAsDraft = draft;
    return (await guitarsService.CreateInitialRevisionAsync(createGuitarRevisionDto, Actor)).ToActionResult();
  }

  [Authorize]
  [HttpPost("{id:int}/create-revision")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> CreateRevision(int id, GuitarCreateRevisionDto createGuitarRevision, [FromQuery] bool draft = false)
  {
    createGuitarRevision.SaveAsDraft = draft;
    return (await guitarsService.CreateRevisionAsync(id, createGuitarRevision, Actor)).ToActionResult();
  }

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("{id:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(409)]
  [ProducesResponseType(500)]
  public async Task<IActionResult> Delete(int id)
    => (await guitarsService.DeleteAsync(id)).ToActionResult();

  [AllowAnonymous]
  [HttpGet("{guitarId:int}/revisions")]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetRevisionHistory([FromQuery] RevisionParams revisionExcerptParams, int guitarId)
    => (await guitarsService.GetRevisionExcerptsAsync(revisionExcerptParams, guitarId)).ToHistoryActionResult(Response, "Guitar");

  [AllowAnonymous]
  [HttpGet("revisions/{revisionId:int}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetRevisionSnapshot(int revisionId)
    => (await guitarsService.GetRevisionSnapshotAsync(revisionId, Actor)).ToActionResult();

  [AllowAnonymous]
  [HttpPatch("revisions/{revisionId:int}/edit")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)]
  [ProducesResponseType(401)]
  [ProducesResponseType(403)]
  [ProducesResponseType(409)]
  public async Task<IActionResult> UpdateRevision(int revisionId, GuitarCreateRevisionDto createGuitarRevision, [FromQuery] bool submit = false)
  {
    createGuitarRevision.SubmitDraft = submit;
    return (await guitarsService.UpdateRevisionAsync(revisionId, createGuitarRevision, Actor)).ToActionResult();
  }

  [AllowAnonymous]
  [HttpGet("{guitarId:int}/revisions/diff")]
  [ProducesResponseType(200)]
  [ProducesResponseType(400)] // If one of the revisionIds dont exist
  public async Task<IActionResult> GetRevisionDiff([FromQuery] int revisionId1, [FromQuery] int revisionId2, int guitarId)
    => (await guitarsService.GetRevisionDiffAsync(revisionId1, revisionId2, guitarId, Actor)).ToActionResult();


}
