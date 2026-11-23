using CakeShop.Application.Interfaces;

using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class OrdersController : ControllerBase
{
    private readonly IOrderService _service;
    public OrdersController(IOrderService service) => _service = service;

    // Records a sale: builds order + line items, deducts stock, saves payment
    // (cash or card). Supports Idempotency-Key header / body key to prevent double-charging.
    [HttpPost("sale")]
    public async Task<ActionResult<OrderDto>> CreateSale(
        [FromBody] CreateSaleRequest request,
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey = null)
    {
        var order = await _service.CreateSaleAsync(request, idempotencyKey);
        return Ok(order);
    }

    [HttpGet]
    public async Task<ActionResult<List<OrderDto>>> GetAll(
        [FromQuery] int limit = 100,
        [FromQuery] DateTime? from = null,
        [FromQuery] DateTime? to = null,
        [FromQuery] string? shopId = null)
    {
        if (from.HasValue && to.HasValue)
        {
            return Ok(await _service.GetByDateRangeAsync(from.Value, to.Value, shopId));
        }
        return Ok(await _service.GetAllAsync(limit, shopId));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<OrderDto>> GetById(string id)
    {
        var order = await _service.GetByIdAsync(id);
        return order == null ? NotFound() : Ok(order);
    }
}