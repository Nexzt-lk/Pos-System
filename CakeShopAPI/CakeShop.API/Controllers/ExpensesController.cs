using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using System.Security.Claims;
using CakeShop.Application.Interfaces;

using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Authorize(Policy = ApiSecurity.ManagerOrOwner)]
[Route("api/[controller]")]
public class ExpensesController : ControllerBase
{
    private readonly IExpenseService _service;
    private readonly IExpenseQueryService _queries;
    public ExpensesController(IExpenseService service, IExpenseQueryService queries) { _service = service; _queries = queries; }

    // Manager and owner. The shop always comes from the session; a literal route wins over {id}.
    [HttpGet("summary")]
    public async Task<IActionResult> GetSummary([FromQuery] string? from, [FromQuery] string? to) =>
        Ok(await _queries.GetSummaryAsync(User.FindFirstValue("shop")!, from, to));

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(string id) =>
        Ok(await _queries.GetByIdAsync(id, User.FindFirstValue("shop")!));

    [HttpGet]
    public async Task<IActionResult> GetAll(
        [FromQuery] string? from,
        [FromQuery] string? to,
        [FromQuery] string? category,
        [FromQuery] string? search,
        [FromQuery] string? shopId = null)
    {
        // The shop always comes from the session (the filter has already refused a different shopId).
        static DateOnly? Date(string? value) =>
            string.IsNullOrWhiteSpace(value) ? null
            : DateOnly.TryParseExact(value, "yyyy-MM-dd", System.Globalization.CultureInfo.InvariantCulture, System.Globalization.DateTimeStyles.None, out var d)
                ? d : throw new CakeShop.Application.Services.DomainException("Dates must use the yyyy-MM-dd format.");
        return Ok(await _service.ListAsync(User.FindFirstValue("shop")!, Date(from), Date(to), category, search));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateExpenseRequest request)
    {
        request.AddedBy = User.FindFirstValue(ClaimTypes.NameIdentifier);
        return Ok(await _service.CreateAsync(request));
    }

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