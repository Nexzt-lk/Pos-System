using CakeShop.API.Security;
using Microsoft.AspNetCore.Authorization;
using CakeShop.Application.Interfaces;
using System.Security.Claims;

using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Authorize(Policy = ApiSecurity.ManagerOrOwner)]
[Route("api/[controller]")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _service;
    private readonly IAnalyticsService _analytics;
    public ReportsController(IReportService service, IAnalyticsService analytics) { _service = service; _analytics = analytics; }

    // GET /api/reports/analytics?period=daily|weekly|monthly|custom&date=2026-08-18&startDate=&endDate=
    // Full owner report with the same shape as the desktop analytics. Manager and owner; the shop
    // always comes from the signed-in session.
    [HttpGet("analytics")]
    public async Task<IActionResult> GetAnalytics(
        [FromQuery] string? period, [FromQuery] string? date,
        [FromQuery] string? startDate, [FromQuery] string? endDate) =>
        Ok(await _analytics.GetReportAsync(User.FindFirstValue("shop")!, period, date, startDate, endDate));

    // GET /api/reports/sales?period=daily|weekly|monthly&date=2026-08-18
    [HttpGet("sales")]
    public async Task<ActionResult<SalesReportDto>> GetSalesReport(
        [FromQuery] string period = "daily",
        [FromQuery] DateTime? date = null,
        [FromQuery] DateTime? startDate = null,
        [FromQuery] DateTime? endDate = null)
    {
        if (!Enum.TryParse<ReportPeriod>(period, true, out var parsedPeriod) || !Enum.IsDefined(parsedPeriod))
            return BadRequest(new { error = "period must be one of: daily, weekly, monthly, custom" });

        var report = await _service.GetSalesReportAsync(parsedPeriod, date, User.FindFirstValue("shop"), startDate, endDate);
        return Ok(report);
    }
}