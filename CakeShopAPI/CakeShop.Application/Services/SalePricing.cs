using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Services;

public static class SalePricing
{
    public static decimal Round(decimal amount) => decimal.Round(amount, 2, MidpointRounding.AwayFromZero);
    public static OrderItem Line(Order order, Product product, SaleItemRequest line, string? role)
    {
        if (!product.IsActive || product.ShopId != order.ShopId)
            throw new NotFoundException("Product is unavailable in this shop.");
        SaleValidator.Money(product.Price, "Product price");
        var gross = Round(product.Price * line.Quantity);
        if (line.Discount > gross) throw new DomainException("Line discount exceeds the line price.");
        if (!SaleRules.IsUnlimited(role) &&
            line.Discount > SaleRules.MaxLineDiscount(product.Price, line.Quantity, gross, product.DiscountPercent))
            throw new DomainException(product.DiscountPercent > 0
                ? $"{product.Name} allows at most a {product.DiscountPercent:0.##}% discount. Ask the owner for more."
                : $"{product.Name} has no discount. Only the owner can give one.", 403);
        return new OrderItem { OrderId = order.Id, ProductId = product.Id, ProductName = product.Name,
            ItemCode = product.ItemCode, UnitPrice = product.Price, CostPrice = product.CostPrice,
            Quantity = line.Quantity, Discount = line.Discount, Subtotal = gross - line.Discount };
    }
    public static void Total(Order order, CreateSaleRequest request, SaleRules rules)
    {
        order.Subtotal = order.Items.Sum(i => i.Subtotal);
        // The API contract supplies the already calculated monetary discount, even for percent promotions.
        if (request.DiscountAmount > order.Subtotal)
            throw new DomainException("Order discount exceeds the subtotal.");
        order.DiscountAmount = request.DiscountAmount;

        // A discount on the whole order is the owner's (or manager's) decision.
        if (order.DiscountAmount > 0 && !SaleRules.IsUnlimited(request.CashierRole))
            throw new DomainException("Only the owner can give a discount on the whole order.", 403);

        // Tax is the server's calculation, never the client's; a mismatch means the screens are out of date.
        var tax = Round((order.Subtotal - order.DiscountAmount) * rules.TaxRatePercent / 100);
        if (request.TaxAmount != tax)
            throw new DomainException($"Tax must be {tax:0.00} at the shop's {rules.TaxRatePercent:0.##}% tax rate.");
        order.TaxAmount = tax;
        order.TotalAmount = order.Subtotal - order.DiscountAmount + order.TaxAmount;
        SaleValidator.Money(order.TotalAmount, "Total");
    }
}
