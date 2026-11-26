namespace CakeShop.Application.DTOs;

// ShopId is overwritten from the signed-in session by ShopScopeFilter; clients cannot choose it.
public class SupplierRequest
{
    public string? ShopId { get; set; }
    public string? Name { get; set; }
    public string? Phone { get; set; }
    public string? ContactPerson { get; set; }
    public string? Email { get; set; }
    public string? Address { get; set; }
    public string? Notes { get; set; }
}

public class SupplierDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public string CreatedAt { get; set; } = string.Empty;
    public string SyncStatus { get; set; } = "pending";
}
