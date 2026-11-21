using Backend.Common;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Route("api/[controller]")]
public class BaseApiController : ControllerBase
{
  protected RevisionActor Actor => new(UserClaimsUtils.GetUserIdOrNull(User), ApplicationRoles.CanModerate(User));
}
