using CakeShop.Application.DTOs;
namespace CakeShop.Application.Interfaces;

// Read-only queries kept apart from the write repositories so the existing ones stay unchanged.
public interface IStockQueries
{
    Task<List<LowStockDto>> GetLowStockAsync(string shopId);
    Task<List<StockPurchaseDto>> GetPurchasesAsync(StockPurchaseFilter filter);
}

public interface IExpenseQueries
{
    Task<ExpenseDetailDto?> GetByIdAsync(string id, string shopId);
    // from/to are inclusive yyyy-MM-dd bounds; today and monthPrefix (yyyy-MM) are business-time values.
    Task<ExpenseSummaryDto> GetSummaryAsync(string shopId, string? from, string? to, string today, string monthPrefix);
}

public interface IStockQueryService
{
    Task<List<LowStockDto>> GetLowStockAsync(string shopId);
    Task<List<StockPurchaseDto>> GetPurchasesAsync(StockPurchaseFilter filter);
}

public interface IExpenseQueryService
{
    Task<ExpenseDetailDto> GetByIdAsync(string id, string shopId);
    Task<ExpenseSummaryDto> GetSummaryAsync(string shopId, string? from, string? to);
}
