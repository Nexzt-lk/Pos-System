namespace CakeShop.Application.DTOs;

public sealed class InventoryProductDraft
{
    public string? CategoryId { get; set; }
    public string Name { get; set; } = "";
    public string? Description { get; set; }
    public decimal Price { get; set; }
    public decimal? CostPrice { get; set; }
    public string? Barcode { get; set; }
    public string Unit { get; set; } = "pcs";
    public bool TrackInventory { get; set; } = true;
    public decimal MinStockAlert { get; set; } = 5;
    public string? ImagePath { get; set; }
}
public sealed class InventoryOperationRequest
{
    public string OperationId { get; set; } = "";
    public string ShopId { get; set; } = "";
    public string? ProductId { get; set; }
    public InventoryProductDraft? NewProduct { get; set; }
    public string Type { get; set; } = "IN";
    public decimal Quantity { get; set; }
    public decimal? Price { get; set; }
    public decimal? CostPrice { get; set; }
    public decimal? CostPerUnit { get; set; }
    public decimal? TotalCost { get; set; }
    public string? SupplierId { get; set; }
    public string? SupplierName { get; set; }
    public string? InvoiceNo { get; set; }
    public string PaymentMethod { get; set; } = "CASH";
    public bool RecordExpense { get; set; } = true;
    public string? Note { get; set; }
    // Always populated from the authenticated session.
    [System.Text.Json.Serialization.JsonIgnore]
    public string DoneBy { get; set; } = "";
}
public sealed record InventoryOperationResult(string ProductId, string? MovementId, decimal QuantityBefore, decimal QuantityAfter);
