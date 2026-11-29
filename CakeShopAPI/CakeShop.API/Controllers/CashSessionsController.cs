using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

// Today and create: any signed-in role. By-date and recent: manager and owner (ShopScopeFilter).
[ApiController]
[Route("api/cash-sessions")]
public class CashSessionsController(ICashSessionService service, IUserRepository users) : ControllerBase
{
    private string Shop => User.FindFirstValue("shop")!;

    [HttpGet("today")]
    public async Task<IActionResult> GetToday([FromQuery] string? terminalId) =>
        Ok(await service.GetTodayAsync(Shop, terminalId));

    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpGet("by-date")]
    public async Task<IActionResult> GetByDate([FromQuery] string date, [FromQuery] string? terminalId) =>
        Ok(await service.GetByDateAsync(Shop, date, terminalId));

    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpGet("recent")]
    public async Task<IActionResult> GetRecent([FromQuery] int? limit) =>
        Ok(await service.GetRecentAsync(Shop, limit));

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateCashSessionRequest request)
    {
        var userId = User.FindFirstValue(ClaimTypes.NameIdentifier)!;
        request.CashierId = userId;
        request.CashierName = (await users.GetByIdAsync(userId))?.Name;
        return Ok(await service.CreateAsync(request));
    }
}
