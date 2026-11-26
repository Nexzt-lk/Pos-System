namespace CakeShop.Domain.Entities;

public class Supplier
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string ShopId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Notes { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public string CreatedAt { get; set; } = string.Empty;
    public string SyncStatus { get; set; } = "pending";
}
