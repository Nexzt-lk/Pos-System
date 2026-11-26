namespace CakeShop.Application.DTOs;

// ShopId, CashierId and CashierName are always taken from the signed-in session, never from the client.
public class CreateCashSessionRequest
{
    public string? ShopId { get; set; }
    public decimal OpeningFloat { get; set; }
    public string? TerminalId { get; set; }
    public string? Notes { get; set; }
    public string? CashierId { get; set; }
    public string? CashierName { get; set; }
}

public class CashSessionDto
{
    public string Id { get; set; } = string.Empty;
    public string ShopId { get; set; } = string.Empty;
    public string SessionDate { get; set; } = string.Empty;
    public string TerminalId { get; set; } = string.Empty;
    public string? CashierId { get; set; }
    public string? CashierName { get; set; }
    public decimal OpeningFloat { get; set; }
    public string? Notes { get; set; }
    public string CreatedAt { get; set; } = string.Empty;
    public string SyncStatus { get; set; } = "pending";
}
