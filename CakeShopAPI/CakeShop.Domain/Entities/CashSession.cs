namespace CakeShop.Domain.Entities;

public class CashSession
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string ShopId { get; set; } = string.Empty;
    public string SessionDate { get; set; } = string.Empty;   // business date, yyyy-MM-dd
    public string TerminalId { get; set; } = "T1";
    public string? CashierId { get; set; }
    public string? CashierName { get; set; }
    public decimal OpeningFloat { get; set; }
    public string? Notes { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
    public string SyncStatus { get; set; } = "pending";
}
