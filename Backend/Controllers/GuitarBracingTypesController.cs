using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Route("api/guitar-bracing-types")]
public class GuitarBracingTypesController(GuitarBracingTypeService bracing) : BaseApiController
{
  [AllowAnonymous, HttpGet]
  public async Task<IActionResult> GetAll() => Ok(await bracing.GetAllAsync());

  [Authorize(Policy = "RequireAdminRole"), HttpPost]
  public async Task<IActionResult> Create(GuitarSpecificationInput input)
    => (await bracing.SaveAsync(null, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole"), HttpPut("{id:int}")]
  public async Task<IActionResult> Update(int id, GuitarSpecificationInput input)
    => (await bracing.SaveAsync(id, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole"), HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await bracing.DeleteAsync(id, Actor)).ToActionResult();
}
