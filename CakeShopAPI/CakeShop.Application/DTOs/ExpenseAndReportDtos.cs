namespace CakeShop.Application.DTOs;

public class CreateExpenseRequest
{
    public string? ShopId { get; set; }
    public string? Category { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateOnly ExpenseDate { get; set; } = DateOnly.FromDateTime(DateTime.UtcNow);
    public string? LinkedProductId { get; set; }  // set when this expense is a restock cost
    public string? LinkedStockMovementId { get; set; }
    public string? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public string? InvoiceNo { get; set; }
    public string? PaymentMethod { get; set; }    // CASH (default), CARD or TRANSFER
    public string? AddedBy { get; set; }          // set from the signed-in user, never from the client
}

public class UpdateExpenseRequest
{
    public string? ShopId { get; set; }
    public string? Category { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateOnly ExpenseDate { get; set; }
    public string? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public string? InvoiceNo { get; set; }
    public string? PaymentMethod { get; set; }
}

public class ExpenseDto
{
    public string Id { get; set; } = string.Empty;
    public string? ShopId { get; set; }
    public string? Category { get; set; }
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public DateOnly ExpenseDate { get; set; }
    public string? LinkedProductId { get; set; }
    public string? LinkedStockMovementId { get; set; }
    public string? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public string? InvoiceNo { get; set; }
    public string PaymentMethod { get; set; } = "CASH";
    public string? AddedBy { get; set; }
    public DateTime CreatedAt { get; set; }
    public string LocalId { get; set; } = string.Empty;
    public string SyncStatus { get; set; } = "pending";
}

// Report period selector used by the reports endpoints
public enum ReportPeriod { Daily, Weekly, Monthly, Custom }

public class PaymentBreakdownDto
{
    public decimal CashAmount { get; set; }
    public int CashCount { get; set; }
    public decimal CashPercentage { get; set; }
    public decimal CardAmount { get; set; }
    public int CardCount { get; set; }
    public decimal CardPercentage { get; set; }
    public decimal TransferAmount { get; set; }
    public int TransferCount { get; set; }
    public decimal TransferPercentage { get; set; }
}

public class CategorySalesDto
{
    public string CategoryId { get; set; } = string.Empty;
    public string CategoryName { get; set; } = string.Empty;
    public decimal QuantitySold { get; set; }
    public decimal Revenue { get; set; }
    public decimal Percentage { get; set; }
}

public class PeakHourDto
{
    public string TimeSlot { get; set; } = string.Empty;
    public int OrderCount { get; set; }
    public decimal Revenue { get; set; }
}

public class SalesReportDto
{
    public ReportPeriod Period { get; set; }
    public DateTime FromDate { get; set; }
    public DateTime ToDate { get; set; }
    public int OrderCount { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public decimal PreviousSales { get; set; }
    public int PreviousOrderCount { get; set; }
    public decimal TotalSubtotal { get; set; }
    public List<ReportItemDto> ItemBreakdown { get; set; } = new();
    public decimal TotalItemsSold { get; set; }
    public decimal TotalSales { get; set; }
    public decimal TotalDiscount { get; set; }
    public decimal TotalTax { get; set; }
    public decimal NetIncome { get; set; }          // TotalSales - TotalTax
    public decimal TotalExpenses { get; set; }
    public decimal ProfitEstimate { get; set; }      // NetIncome - CostOfGoodsSold - TotalExpenses
    public decimal CostOfGoodsSold { get; set; }
    public PaymentBreakdownDto? PaymentBreakdown { get; set; }
    public List<CategorySalesDto> CategoryBreakdown { get; set; } = new();
    public PeakHourDto? PeakSlot { get; set; }
    public List<TopProductDto> TopProducts { get; set; } = new();
    public List<ReportTimelineDto> Timeline { get; set; } = new();
    public List<DailyBreakdownDto> DailyBreakdown { get; set; } = new();
    public List<OrderDto> RecentOrders { get; set; } = new();
}

public class TopProductDto
{
    public string ProductName { get; set; } = string.Empty;
    public decimal QuantitySold { get; set; }
    public decimal Revenue { get; set; }
}

public class DailyBreakdownDto
{
    public DateOnly Date { get; set; }
    public decimal Sales { get; set; }
    public decimal Expenses { get; set; }
    public int OrderCount { get; set; }
}

public class ReportItemDto
{
    public string ProductId { get; set; } = "";
    public string ProductName { get; set; } = "";
    public string ItemCode { get; set; } = "";
    public string CategoryName { get; set; } = "";
    public decimal AverageUnitPrice { get; set; }
    public decimal AverageCostPrice { get; set; }
    public decimal Quantity { get; set; }
    public decimal Discount { get; set; }
    public decimal Revenue { get; set; }
    public decimal Cost { get; set; }
}

public class ReportTimelineDto
{
    public string Label { get; set; } = "";
    public string? Date { get; set; }
    public string? Hour { get; set; }
    public decimal Revenue { get; set; }
    public int Orders { get; set; }
    public decimal Discount { get; set; }
    public decimal AvgTicket => Orders > 0 ? Math.Round(Revenue / Orders, 2, MidpointRounding.AwayFromZero) : 0;
}
