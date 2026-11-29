using CakeShop.Application.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

// First-run setup. Open without signing in, but only until the shop has an owner who can sign in;
// after that the status says so and completing setup again is refused.
[ApiController]
[Route("api/[controller]")]
[AllowAnonymous]
public class SetupController(ISetupService setup) : ControllerBase
{
    [HttpGet("status")]
    public async Task<IActionResult> GetStatus() => Ok(new { needsSetup = await setup.NeedsSetupAsync() });

    [HttpPost]
    public async Task<IActionResult> Complete([FromBody] SetupRequest request)
    {
        await setup.CompleteAsync(request);
        return NoContent();
    }
}
