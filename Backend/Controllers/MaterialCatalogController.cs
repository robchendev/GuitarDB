using Backend.DTOs;
using Backend.Enums;
using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[Authorize(Policy = "RequireModeratorRole")]
public class MaterialCatalogController(IMaterialCatalogService service) : BaseApiController
{
  [HttpPost("{type}")]
  public async Task<IActionResult> Add(MaterialCatalogType type, MaterialCatalogInput input)
    => (await service.SaveAsync(type, input)).ToActionResult();

  [HttpPut("{type}/{id:int}")]
  public async Task<IActionResult> Rename(MaterialCatalogType type, int id, MaterialCatalogInput input)
    => (await service.SaveAsync(type, input, id)).ToActionResult();

  [Authorize(Policy = "RequireAdminRole")]
  [HttpDelete("materials/{id:int}")]
  public async Task<IActionResult> DeleteMaterial(int id)
    => (await service.DeleteMaterialAsync(id)).ToActionResult();
}
