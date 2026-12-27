using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Route("api/guitar-body-shapes")]
public class GuitarBodyShapesController(GuitarBodyShapeService shapes) : BaseApiController
{
  [AllowAnonymous, HttpGet]
  public async Task<IActionResult> GetAll() => Ok(await shapes.GetAllAsync());

  [Authorize(Policy = "RequireAdminRole"), HttpPost]
  public async Task<IActionResult> Create(GuitarSpecificationInput input)
    => (await shapes.SaveAsync(null, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole"), HttpPut("{id:int}")]
  public async Task<IActionResult> Update(int id, GuitarSpecificationInput input)
    => (await shapes.SaveAsync(id, input, Actor)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole"), HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await shapes.DeleteAsync(id, Actor)).ToActionResult();
}
