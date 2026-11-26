namespace CakeShop.Application.DTOs;

public class LowStockDto
{
    public string ProductId { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string Unit { get; set; } = "pcs";
    public decimal CurrentStock { get; set; }
    public decimal MinQuantity { get; set; }
}

// ShopId is always the signed-in shop; it is never read from the client.
public class StockPurchaseFilter
{
    public string? ShopId { get; set; }
    public string? From { get; set; }
    public string? To { get; set; }
    public string? ProductId { get; set; }
    public string? SupplierId { get; set; }
    public string? Search { get; set; }
}

public class StockPurchaseDto
{
    public string Id { get; set; } = string.Empty;
    public string ProductId { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string ItemCode { get; set; } = string.Empty;
    public string Unit { get; set; } = "pcs";
    public string Type { get; set; } = "IN";
    public decimal Quantity { get; set; }
    public decimal QuantityBefore { get; set; }
    public decimal QuantityAfter { get; set; }
    public decimal CostPerUnit { get; set; }
    public decimal TotalCost { get; set; }
    public string SupplierId { get; set; } = string.Empty;
    public string SupplierName { get; set; } = "Direct Purchase";
    public string InvoiceNo { get; set; } = string.Empty;
    public string PaymentMethod { get; set; } = "CASH";
    public string Note { get; set; } = string.Empty;
    public string DoneBy { get; set; } = "Owner";
    public string CreatedAt { get; set; } = string.Empty;
}

public class ExpenseDetailDto
{
    public string Id { get; set; } = string.Empty;
    public string ShopId { get; set; } = string.Empty;
    public string Category { get; set; } = "Other";
    public string Description { get; set; } = string.Empty;
    public decimal Amount { get; set; }
    public string ExpenseDate { get; set; } = string.Empty;
    public string? LinkedProductId { get; set; }
    public string? LinkedStockMovementId { get; set; }
    public string? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public string? InvoiceNo { get; set; }
    public string PaymentMethod { get; set; } = "CASH";
    public string AddedBy { get; set; } = "Cashier";
    public string CreatedAt { get; set; } = string.Empty;
    public string LocalId { get; set; } = string.Empty;
    public string SyncStatus { get; set; } = "pending";
}

public class ExpenseCategoryTotalDto
{
    public string Category { get; set; } = "Other";
    public decimal Total { get; set; }
    public int Count { get; set; }
}

public class ExpenseSummaryDto
{
    public decimal TotalAmount { get; set; }
    public int Count { get; set; }
    public decimal AvgAmount { get; set; }
    public decimal MaxAmount { get; set; }
    public decimal TodayTotal { get; set; }
    public int TodayCount { get; set; }
    public decimal MonthTotal { get; set; }
    public List<ExpenseCategoryTotalDto> CategoryBreakdown { get; set; } = new();
}
