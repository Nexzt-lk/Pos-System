using CakeShop.Application.DTOs;
using System.Text.RegularExpressions;
namespace CakeShop.Application.Services;

public static class SaleValidator
{
    public static string ResolveKey(CreateSaleRequest request, string? header) =>
        new[] { header, request.IdempotencyKey, request.LocalId }
            .FirstOrDefault(k => !string.IsNullOrWhiteSpace(k))?.Trim() ?? Guid.NewGuid().ToString();

    public static void Validate(CreateSaleRequest request)
    {
        if (string.IsNullOrWhiteSpace(request.ShopId) || string.IsNullOrWhiteSpace(request.CashierId))
            throw new DomainException("A shop and authenticated cashier are required.");
        if (request.Items == null || request.Items.Count is < 1 or > 200)
            throw new DomainException("A sale must contain between 1 and 200 lines.");
        if (request.TerminalId == null || !Regex.IsMatch(request.TerminalId, "^[A-Za-z0-9]{1,16}$"))
            throw new DomainException("Terminal ID must contain 1 to 16 letters or digits.");
        if (request.DiscountType is not (null or "fixed" or "percent"))
            throw new DomainException("Discount type must be fixed or percent.");
        Money(request.DiscountAmount, "Order discount");
        Money(request.TaxAmount, "Tax");
        if (request.CashGiven.HasValue) Money(request.CashGiven.Value, "Cash given");
        if ((request.Note?.Length ?? 0) > 2000 || (request.CardReferenceNo?.Length ?? 0) > 200)
            throw new DomainException("Sale note or payment reference is too long.");
        foreach (var line in request.Items)
        {
            if (line == null || string.IsNullOrWhiteSpace(line.ProductId) || line.Quantity <= 0 ||
                line.Quantity > 1000000 || decimal.Round(line.Quantity, 3) != line.Quantity)
                throw new DomainException("Each line requires a product and positive quantity with at most 3 decimal places.");
            Money(line.Discount, "Line discount");
        }
    }
    public static void ValidateReplay(CakeShop.Domain.Entities.Order order, CreateSaleRequest request)
    {
        var stored = order.Items.Select(i => (i.ProductId, i.Quantity, i.Discount)).OrderBy(i => i.ProductId).ThenBy(i => i.Quantity).ThenBy(i => i.Discount);
        var requested = request.Items.Select(i => (i.ProductId, i.Quantity, i.Discount)).OrderBy(i => i.ProductId).ThenBy(i => i.Quantity).ThenBy(i => i.Discount);
        var payment = order.Payments.SingleOrDefault();
        if (order.CashierId != request.CashierId || order.DiscountAmount != request.DiscountAmount || order.TaxAmount != request.TaxAmount ||
            (order.Note ?? "") != (request.Note ?? "") || !stored.SequenceEqual(requested) || payment == null ||
            !string.Equals(payment.Method, request.PaymentMethod, StringComparison.OrdinalIgnoreCase) ||
            (payment.Method == "CASH" && payment.CashGiven != request.CashGiven) || (payment.ReferenceNo ?? "") != (request.CardReferenceNo ?? ""))
            throw new ConflictException("This retry key belongs to a different sale. Recover the original receipt before starting another sale.");
    }

    public static void Money(decimal value, string name)
    {
        if (value < 0 || value > 1000000000 || decimal.Round(value, 2) != value)
            throw new DomainException($"{name} must be a nonnegative amount with at most 2 decimal places.");
    }
}
