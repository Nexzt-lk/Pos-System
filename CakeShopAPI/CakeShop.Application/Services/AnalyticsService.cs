using System.Globalization;
using System.Text.Json.Nodes;
using CakeShop.Application.Interfaces;
namespace CakeShop.Application.Services;

// Validates the request and resolves the date range exactly like the desktop reportRange.ts and
// shared/reportDates.ts, then hands the range to the query layer.
public class AnalyticsService(IAnalyticsQueries queries, BusinessTime time) : IAnalyticsService
{
    private static readonly string[] Periods = ["daily", "weekly", "monthly", "custom"];
    private const string Format = "yyyy-MM-dd";

    public Task<JsonObject> GetReportAsync(string shopId, string? period, string? date, string? startDate, string? endDate)
    {
        if (string.IsNullOrWhiteSpace(shopId)) throw new DomainException("A specific authorized shop is required.");
        var kind = string.IsNullOrWhiteSpace(period) ? "daily" : period.Trim().ToLowerInvariant();
        if (!Periods.Contains(kind)) throw new DomainException("Invalid report period.");
        var anchorInput = Parse(date);
        var startInput = Parse(startDate);
        var endInput = Parse(endDate);
        if (kind == "custom" && (startInput == null || endInput == null)) throw new DomainException("Custom report dates are required.");
        return queries.GetReportAsync(shopId, Resolve(kind, anchorInput, startInput, endInput));
    }

    public AnalyticsRange Resolve(string period, DateOnly? anchorInput, DateOnly? startInput, DateOnly? endInput)
    {
        var anchor = anchorInput ?? DateOnly.FromDateTime(time.Local(DateTime.UtcNow));
        DateOnly start, end, prevStart, prevEnd;
        switch (period)
        {
            case "daily":
                start = end = anchor;
                prevStart = prevEnd = anchor.AddDays(-1);
                break;
            case "weekly": // seven days ending on the anchor date
                start = anchor.AddDays(-6); end = anchor;
                prevStart = anchor.AddDays(-13); prevEnd = anchor.AddDays(-7);
                break;
            case "monthly":
                start = new DateOnly(anchor.Year, anchor.Month, 1);
                end = new DateOnly(anchor.Year, anchor.Month, DateTime.DaysInMonth(anchor.Year, anchor.Month));
                var previous = anchor.AddMonths(-1);
                prevStart = new DateOnly(previous.Year, previous.Month, 1);
                prevEnd = new DateOnly(previous.Year, previous.Month, DateTime.DaysInMonth(previous.Year, previous.Month));
                break;
            default: // custom
                start = startInput ?? anchor.AddDays(-29);
                end = endInput ?? anchor;
                var days = end.DayNumber - start.DayNumber + 1;
                prevEnd = start.AddDays(-1);
                prevStart = prevEnd.AddDays(-(days - 1));
                break;
        }
        var span = end.DayNumber - start.DayNumber;
        if (span < 0 || span > 366) throw new DomainException("Report date range must be at most 367 days.");
        string F(DateOnly d) => d.ToString(Format, CultureInfo.InvariantCulture);
        return new AnalyticsRange(period, F(start), F(end), F(prevStart), F(prevEnd));
    }

    private static DateOnly? Parse(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (!DateOnly.TryParseExact(value, Format, CultureInfo.InvariantCulture, DateTimeStyles.None, out var date))
            throw new DomainException("Invalid report date.");
        return date;
    }
}
