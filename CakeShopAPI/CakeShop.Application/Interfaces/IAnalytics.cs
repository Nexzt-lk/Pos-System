using System.Text.Json.Nodes;
namespace CakeShop.Application.Interfaces;

// Resolved, validated business-date range. All values are yyyy-MM-dd.
public sealed record AnalyticsRange(string Period, string Start, string End, string PreviousStart, string PreviousEnd);

public interface IAnalyticsQueries
{
    // The report is a JSON tree with the exact property names the desktop report already uses
    // (snake_case rows, camelCase owner metrics), so the existing report screens work unchanged.
    Task<JsonObject> GetReportAsync(string shopId, AnalyticsRange range);
}

public interface IAnalyticsService
{
    Task<JsonObject> GetReportAsync(string shopId, string? period, string? date, string? startDate, string? endDate);
}
