using Backend.Extensions;
using Backend.Interfaces.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class CountriesController(ICountryService countriesService) : BaseApiController
{
  [AllowAnonymous]
  [HttpGet]
  [ProducesResponseType(200)]
  public async Task<IActionResult> GetAll([FromQuery] string? name, [FromQuery] string? id)
    => Ok(await countriesService.GetAllAsync(name, id));

  [AllowAnonymous]
  [HttpGet("{id}")]
  [ProducesResponseType(200)]
  [ProducesResponseType(404)]
  public async Task<IActionResult> GetById(string id)
    => (await countriesService.GetByIdAsync(id)).ToActionResult();
}
