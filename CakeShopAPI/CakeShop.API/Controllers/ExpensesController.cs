using CakeShop.Application.Interfaces;

using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ExpensesController : ControllerBase
{
    private readonly IExpenseService _service;
    public ExpensesController(IExpenseService service) => _service = service;

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] string? shopId = null)
    {
        if (!string.IsNullOrEmpty(from) && !string.IsNullOrEmpty(to)
            && DateOnly.TryParse(from, out var fromDate)
            && DateOnly.TryParse(to, out var toDate))
        {
            return Ok(await _service.GetByDateRangeAsync(fromDate, toDate, shopId));
        }
        return Ok(await _service.GetAllAsync(shopId));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateExpenseRequest request)
        => Ok(await _service.CreateAsync(request));

    [HttpPut("{id}")]
    public async Task<IActionResult> Update(string id, [FromBody] UpdateExpenseRequest request)
        => Ok(await _service.UpdateAsync(id, request));

    [HttpDelete("{id}")]
    public async Task<IActionResult> Delete(string id)
    {
        await _service.DeleteAsync(id);
        return NoContent();
    }
}