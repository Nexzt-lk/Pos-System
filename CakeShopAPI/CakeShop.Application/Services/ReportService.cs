using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
namespace CakeShop.Application.Services;

public sealed class ReportService(IReportQueries queries, BusinessTime time) : IReportService
{
    public Task<SalesReportDto> GetSalesReportAsync(ReportPeriod period, DateTime? referenceDate = null, string? shopId = null, DateTime? startDate = null, DateTime? endDate = null)
    {
        if (string.IsNullOrWhiteSpace(shopId)) throw new DomainException("Shop is required.");
        if (period == ReportPeriod.Custom)
        {
            if (!startDate.HasValue || !endDate.HasValue || endDate.Value.Date < startDate.Value.Date ||
                (endDate.Value.Date - startDate.Value.Date).TotalDays > 366)
                throw new DomainException("A valid custom range of at most 367 days is required.");
            return queries.ReadAsync(period, startDate.Value.Date, endDate.Value.Date.AddDays(1), shopId);
        }
        var day = (referenceDate ?? time.Local(DateTime.UtcNow)).Date;
        var start = period switch {
            ReportPeriod.Daily => day,
            ReportPeriod.Weekly => day.AddDays(-6),
            ReportPeriod.Monthly => new DateTime(day.Year, day.Month, 1),
            _ => throw new DomainException("Unknown report period.")
        };
        var end = period switch { ReportPeriod.Daily => start.AddDays(1), ReportPeriod.Weekly => start.AddDays(7), _ => start.AddMonths(1) };
        return queries.ReadAsync(period, start, end, shopId);
    }
}
