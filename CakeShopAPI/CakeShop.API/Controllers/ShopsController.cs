using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using CakeShop.Application.Interfaces;
using System.Security.Claims;
using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ShopsController : ControllerBase
{
    private readonly IShopService _shops;

    public ShopsController(IShopService shops)
    {
        _shops = shops;
    }

    /// <summary>
    /// Gets current branch details, name, address, currency, and receipt footer
    /// </summary>
    [HttpGet("current")]
    public async Task<IActionResult> GetCurrent()
    {
        var shop = await _shops.GetCurrentShopAsync(User.FindFirstValue("shop"));
        return Ok(shop);
    }

    /// <summary>
    /// Updates current branch details or receipt footer
    /// </summary>
    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpPut("current")]
    public async Task<IActionResult> UpdateCurrent([FromBody] UpdateShopRequest request)
    {
        var updated = await _shops.UpdateCurrentShopAsync(request, User.FindFirstValue("shop"));
        return Ok(updated);
    }
}
