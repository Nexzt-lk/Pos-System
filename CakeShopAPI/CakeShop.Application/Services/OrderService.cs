using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;

namespace CakeShop.Application.Services;

public class OrderService : IOrderService
{
    private readonly IOrderRepository _orders;
    private readonly ISaleUnitOfWorkFactory _transactions;
    private readonly IReadOnlyDictionary<string, IPaymentProcessor> _payments;
    private readonly SaleRules _rules;
    public OrderService(IOrderRepository orders, ISaleUnitOfWorkFactory transactions, IEnumerable<IPaymentProcessor> payments, SaleRules rules)
    {
        _orders = orders;
        _transactions = transactions;
        _rules = rules;
        _payments = payments.ToDictionary(p => p.Method, StringComparer.OrdinalIgnoreCase);
    }

    public async Task<OrderDto> CreateSaleAsync(CreateSaleRequest request, string? headerIdempotencyKey = null)
    {
        SaleValidator.Validate(request);
        var key = SaleValidator.ResolveKey(request, headerIdempotencyKey);
        if (key.Length > 128) throw new DomainException("Idempotency key must not exceed 128 characters.");
        using var sale = _transactions.Begin();
        var existing = await sale.FindOrderAsync(key);
        if (existing != null)
        {
            if (existing.ShopId != request.ShopId) throw new ConflictException("Idempotency key already used.");
            SaleValidator.ValidateReplay(existing, request);
            return MapToDto(existing);
        }
        var order = new Order { LocalId = key, ShopId = request.ShopId!, CashierId = request.CashierId,
            DiscountType = request.DiscountType, Note = request.Note };
        var tracked = new HashSet<string>();
        foreach (var line in request.Items)
        {
            var product = await sale.GetProductAsync(line.ProductId) ?? throw new NotFoundException("Product not found.");
            order.Items.Add(SalePricing.Line(order, product, line, request.CashierRole));
            if (product.TrackInventory) tracked.Add(product.Id);
        }
        SalePricing.Total(order, request, _rules);
        if (request.PaymentMethod == null || !_payments.TryGetValue(request.PaymentMethod, out var processor))
            throw new DomainException("Unsupported payment method.");
        order.Payments.Add(processor.Prepare(order, request));
        order.OrderNo = await sale.NextNumberAsync(order.ShopId, request.TerminalId, order.CreatedAt);
        foreach (var item in order.Items.Where(i => tracked.Contains(i.ProductId)))
            await sale.DecrementStockAsync(order, item);
        await sale.SaveAsync(order);
        sale.Commit();
        return MapToDto(order);
    }

    public async Task<OrderDto?> GetByIdAsync(string id)
    {
        var order = await _orders.GetByIdAsync(id);
        return order == null ? null : MapToDto(order);
    }

    public async Task<List<OrderDto>> GetAllAsync(int limit = 100, string? shopId = null)
    {
        var orders = await _orders.GetAllAsync(limit, shopId);
        return orders.Select(MapToDto).ToList();
    }

    public async Task<List<OrderDto>> GetByDateRangeAsync(DateTime fromUtc, DateTime toUtc, string? shopId = null)
    {
        var orders = await _orders.GetByDateRangeAsync(fromUtc, toUtc, shopId);
        return orders.Select(MapToDto).ToList();
    }

    public static OrderDto MapToDto(Order order) => new()
    {
        Id = order.Id,
        ShopId = order.ShopId,
        LocalId = order.LocalId,
        OrderNo = order.OrderNo,
        CashierId = order.CashierId,
        Subtotal = order.Subtotal,
        DiscountAmount = order.DiscountAmount,
        TaxAmount = order.TaxAmount,
        TotalAmount = order.TotalAmount,
        Status = order.Status,
        CreatedAt = order.CreatedAt,
        Items = order.Items.Select(i => new OrderItemDto
        {
            ProductName = i.ProductName,
            ItemCode = i.ItemCode,
            UnitPrice = i.UnitPrice,
            Quantity = i.Quantity,
            Discount = i.Discount,
            Subtotal = i.Subtotal
        }).ToList(),
        Payments = order.Payments.Select(p => new PaymentDto
        {
            Method = p.Method,
            Amount = p.Amount,
            CashGiven = p.CashGiven,
            ChangeGiven = p.ChangeGiven
        }).ToList()
    };
}