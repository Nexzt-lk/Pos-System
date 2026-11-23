using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Services;

public static class SalePricing
{
    public static decimal Round(decimal amount) => decimal.Round(amount, 2, MidpointRounding.AwayFromZero);
    public static OrderItem Line(Order order, Product product, SaleItemRequest line)
    {
        if (!product.IsActive || product.ShopId != order.ShopId)
            throw new NotFoundException("Product is unavailable in this shop.");
        SaleValidator.Money(product.Price, "Product price");
        var gross = Round(product.Price * line.Quantity);
        if (line.Discount > gross) throw new DomainException("Line discount exceeds the line price.");
        return new OrderItem { OrderId = order.Id, ProductId = product.Id, ProductName = product.Name,
            ItemCode = product.ItemCode, UnitPrice = product.Price, CostPrice = product.CostPrice,
            Quantity = line.Quantity, Discount = line.Discount, Subtotal = gross - line.Discount };
    }
    public static void Total(Order order, CreateSaleRequest request)
    {
        order.Subtotal = order.Items.Sum(i => i.Subtotal);
        // The API contract supplies the already calculated monetary discount, even for percent promotions.
        if (request.DiscountAmount > order.Subtotal)
            throw new DomainException("Order discount exceeds the subtotal.");
        order.DiscountAmount = request.DiscountAmount;
        order.TaxAmount = request.TaxAmount;
        order.TotalAmount = order.Subtotal - order.DiscountAmount + order.TaxAmount;
        SaleValidator.Money(order.TotalAmount, "Total");
    }
}
