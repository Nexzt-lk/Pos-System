using System.Globalization;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
namespace CakeShop.Application.Services;

internal static class QueryRules
{
    public static string Shop(string? shopId) =>
        string.IsNullOrWhiteSpace(shopId) ? throw new DomainException("Shop is required.") : shopId;

    // Optional yyyy-MM-dd bound.
    public static string? Date(string? value, string field)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        if (!DateOnly.TryParseExact(value, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            throw new DomainException($"{field} must use the yyyy-MM-dd format.");
        return value;
    }

    public static void Range(string? from, string? to)
    {
        if (from != null && to != null && string.CompareOrdinal(from, to) > 0)
            throw new DomainException("The start date must not be after the end date.");
    }
}

public class StockQueryService(IStockQueries queries) : IStockQueryService
{
    public Task<List<LowStockDto>> GetLowStockAsync(string shopId) =>
        queries.GetLowStockAsync(QueryRules.Shop(shopId));

    public Task<List<StockPurchaseDto>> GetPurchasesAsync(StockPurchaseFilter filter)
    {
        filter.ShopId = QueryRules.Shop(filter.ShopId);
        filter.From = QueryRules.Date(filter.From, "From");
        filter.To = QueryRules.Date(filter.To, "To");
        QueryRules.Range(filter.From, filter.To);
        if (filter.Search is { Length: > 200 }) throw new DomainException("Search text is too long.");
        return queries.GetPurchasesAsync(filter);
    }
}

public class ExpenseQueryService(IExpenseQueries queries, BusinessTime time) : IExpenseQueryService
{
    public async Task<ExpenseDetailDto> GetByIdAsync(string id, string shopId) =>
        await queries.GetByIdAsync(id, QueryRules.Shop(shopId)) ?? throw new NotFoundException("Expense not found in this shop.");

    public Task<ExpenseSummaryDto> GetSummaryAsync(string shopId, string? from, string? to)
    {
        var start = QueryRules.Date(from, "From");
        var end = QueryRules.Date(to, "To");
        QueryRules.Range(start, end);
        var now = time.Local(DateTime.UtcNow);
        return queries.GetSummaryAsync(QueryRules.Shop(shopId), start, end,
            now.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture), now.ToString("yyyy-MM", CultureInfo.InvariantCulture));
    }
}
