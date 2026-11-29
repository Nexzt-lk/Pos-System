namespace CakeShop.Application.Services;

// Shop-wide sale settings, read from configuration (section "Sales"). The server applies them to every sale,
// so a modified or faulty client cannot change what a sale costs.
public sealed class SaleRules
{
    // The shop's tax rate in percent. The server calculates the tax; the client's figure must match it.
    public decimal TaxRatePercent { get; init; } = 0;

    // Owners and managers may give any discount. Everyone else may give only the discount the owner set on
    // each product, and no discount on the whole order.
    public static bool IsUnlimited(string? role) => role is "owner" or "manager";

    // The most a cashier may take off one line: the product's discount, plus (for weighed items sold by
    // price) the rounding left when the typed price is turned into a weight of at most 3 decimals.
    public static decimal MaxLineDiscount(decimal unitPrice, decimal quantity, decimal gross, decimal discountPercent)
    {
        var preset = SalePricing.Round(gross * discountPercent / 100);
        var rounding = quantity == decimal.Truncate(quantity) ? 0 : SalePricing.Round(unitPrice / 1000);
        return preset + rounding;
    }
}
