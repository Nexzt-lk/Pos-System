using CakeShop.Application.DTOs;
namespace CakeShop.Application.Services;
public static class InventoryOperationValidator
{
    public static void Validate(InventoryOperationRequest r)
    {
        if (!Guid.TryParseExact(r.OperationId, "D", out _) || string.IsNullOrWhiteSpace(r.ShopId) || string.IsNullOrWhiteSpace(r.DoneBy))
            throw new DomainException("An operation ID, shop and authenticated user are required.");
        if ((!string.IsNullOrWhiteSpace(r.ProductId)) == (r.NewProduct != null)) throw new DomainException("Choose an existing or new product.");
        if (r.Type is not ("IN" or "OUT" or "ADJUST" or "RETURN" or "DAMAGE") || r.NewProduct != null && r.Type != "IN")
            throw new DomainException("Invalid inventory movement type.");
        if (r.Quantity < 0 || r.Quantity > 1000000 || decimal.Round(r.Quantity,3) != r.Quantity || r.Quantity == 0 && r.Type != "ADJUST" && r.NewProduct == null)
            throw new DomainException("Invalid stock quantity.");
        foreach (var money in new[] { r.Price,r.CostPrice,r.CostPerUnit,r.TotalCost,r.NewProduct?.Price,r.NewProduct?.CostPrice })
            if (money.HasValue) SaleValidator.Money(money.Value,"Inventory amount");
        if (r.PaymentMethod is not ("CASH" or "CARD" or "TRANSFER")) throw new DomainException("Invalid payment method.");
        if (r.NewProduct != null && (r.NewProduct.MinStockAlert < 0 || r.NewProduct.MinStockAlert > 1000000 || decimal.Round(r.NewProduct.MinStockAlert,3) != r.NewProduct.MinStockAlert))
            throw new DomainException("Invalid low-stock threshold.");
        if (r.NewProduct?.TrackInventory == false && r.Quantity != 0) throw new DomainException("Untracked products cannot have opening stock.");
        if (r.NewProduct != null && (string.IsNullOrWhiteSpace(r.NewProduct.Name) || string.IsNullOrWhiteSpace(r.NewProduct.Unit)))
            throw new DomainException("Product name and unit are required.");
    }
}
