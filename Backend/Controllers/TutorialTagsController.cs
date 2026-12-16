using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

public class TutorialTagsController(TutorialTagService tags) : BaseApiController
{
  [AllowAnonymous, HttpGet]
  public async Task<IActionResult> GetAll() => Ok(await tags.GetAllAsync());
  [Authorize(Policy = "RequireModeratorRole"), HttpPost]
  public async Task<IActionResult> Create(TutorialTagInput input)
    => (await tags.SaveAsync(null, input, Actor)).ToActionResult();
  [Authorize(Policy = "RequireModeratorRole"), HttpPut("{id:int}")]
  public async Task<IActionResult> Update(int id, TutorialTagInput input)
    => (await tags.SaveAsync(id, input, Actor)).ToActionResult();
  [Authorize(Policy = "RequireModeratorRole"), HttpDelete("{id:int}")]
  public async Task<IActionResult> Delete(int id)
    => (await tags.DeleteAsync(id, Actor)).ToActionResult();
}
