using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using CakeShop.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Authorize(Policy = ApiSecurity.OwnerOnly)]
[Route("api/[controller]")]
public class SyncController : ControllerBase
{
    private readonly ISyncService _syncService;

    public SyncController(ISyncService syncService)
    {
        _syncService = syncService;
    }

    [HttpGet("status")]
    public async Task<IActionResult> GetStatus()
    {
        var status = await _syncService.GetSyncStatusAsync();
        return Ok(status);
    }

    [HttpPost("trigger")]
    public async Task<IActionResult> TriggerManualSync([FromServices] IOperationalStatus status)
    {
        var count = await _syncService.SyncPendingLocalQueueAsync();
        return Ok(new { success = status.Get("sync").State == "succeeded", count, status = status.Get("sync") });
    }
}
