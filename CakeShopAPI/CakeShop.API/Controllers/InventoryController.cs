using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using CakeShop.Application.Interfaces;
using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class InventoryController : ControllerBase
{
    private readonly IInventoryService _service;
    private readonly IInventoryOperations _operations;
    private readonly IStockQueryService _queries;
    public InventoryController(IInventoryService service, IInventoryOperations operations, IStockQueryService queries) { _service = service; _operations = operations; _queries = queries; }

    // Any signed-in role (cashiers see low-stock alerts); the shop always comes from the session.
    [HttpGet("low-stock")]
    public async Task<IActionResult> GetLowStock() =>
        Ok(await _queries.GetLowStockAsync(User.FindFirstValue("shop")!));

    // Manager and owner.
    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpGet("purchases")]
    public async Task<IActionResult> GetPurchases([FromQuery] StockPurchaseFilter filter)
    {
        filter.ShopId = User.FindFirstValue("shop")!;
        return Ok(await _queries.GetPurchasesAsync(filter));
    }

    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpPost("operation")]
    public async Task<ActionResult<InventoryOperationResult>> SaveOperation([FromBody] InventoryOperationRequest request) =>
        Ok(await _operations.SaveAsync(request));

    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpPost("movement")]
    public async Task<ActionResult<StockMovementDto>> RecordMovement([FromBody] RecordStockMovementRequest request)
    {
        try
        {
            var result = await _service.RecordMovementAsync(request);
            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { error = ex.Message });
        }
    }

    [Authorize(Policy = ApiSecurity.ManagerOrOwner)]
    [HttpGet("movements/{productId}")]
    public async Task<ActionResult<List<StockMovementDto>>> GetByProduct(string productId)
    {
        return Ok(await _service.GetMovementsByProductAsync(productId));
    }
}
