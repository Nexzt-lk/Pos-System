using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;

namespace CakeShop.Application.Services;

public class ExpenseService : IExpenseService
{
    private static readonly string[] PaymentMethods = ["CASH", "CARD", "TRANSFER"];
    private readonly IExpenseRepository _expenses;

    public ExpenseService(IExpenseRepository expenses)
    {
        _expenses = expenses;
    }

    public async Task<ExpenseDto> CreateAsync(CreateExpenseRequest request)
    {
        Validate(request.Amount, request.Description, request.PaymentMethod);
        var expense = new Expense
        {
            ShopId = string.IsNullOrWhiteSpace(request.ShopId) ? "b0000000-0000-0000-0000-000000000001" : request.ShopId,
            Category = string.IsNullOrWhiteSpace(request.Category) ? "Other" : request.Category,
            Description = request.Description.Trim(),
            Amount = request.Amount,
            ExpenseDate = request.ExpenseDate,
            LinkedProductId = Blank(request.LinkedProductId),
            LinkedStockMovementId = Blank(request.LinkedStockMovementId),
            SupplierId = Blank(request.SupplierId),
            SupplierName = Blank(request.SupplierName),
            InvoiceNo = Blank(request.InvoiceNo),
            PaymentMethod = Method(request.PaymentMethod),
            AddedBy = Blank(request.AddedBy)
        };

        await _expenses.AddAsync(expense);
        return MapToDto(expense);
    }

    public async Task<List<ExpenseDto>> GetAllAsync(string? shopId = null)
    {
        var expenses = await _expenses.GetAllAsync(shopId);
        return expenses.Select(MapToDto).ToList();
    }

    public async Task<List<ExpenseDto>> GetByDateRangeAsync(DateOnly from, DateOnly to, string? shopId = null)
    {
        var expenses = await _expenses.GetByDateRangeAsync(from, to, shopId);
        return expenses.Select(MapToDto).ToList();
    }

    // Same filtering and order as the desktop expense list: newest first, optional category and text search.
    public async Task<List<ExpenseDto>> ListAsync(string shopId, DateOnly? from, DateOnly? to, string? category, string? search)
    {
        if (from != null && to != null && from > to) throw new DomainException("The start date must not be after the end date.");
        var rows = await _expenses.GetAllAsync(shopId);
        IEnumerable<Expense> query = rows;
        if (from != null) query = query.Where(e => e.ExpenseDate >= from);
        if (to != null) query = query.Where(e => e.ExpenseDate <= to);
        if (!string.IsNullOrWhiteSpace(category) && category != "all")
            query = query.Where(e => string.Equals(e.Category ?? "Other", category, StringComparison.OrdinalIgnoreCase));
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            bool Has(string? value) => value != null && value.Contains(term, StringComparison.OrdinalIgnoreCase);
            query = query.Where(e => Has(e.Description) || Has(e.Category) || Has(e.AddedBy) || Has(e.SupplierName) || Has(e.InvoiceNo));
        }
        return query.OrderByDescending(e => e.ExpenseDate).ThenByDescending(e => e.CreatedAt).Select(MapToDto).ToList();
    }

    public async Task<ExpenseDto> UpdateAsync(string id, UpdateExpenseRequest request)
    {
        Validate(request.Amount, request.Description, request.PaymentMethod);
        var all = await _expenses.GetAllAsync(request.ShopId);
        var existing = all.FirstOrDefault(e => e.Id == id)
            ?? throw new NotFoundException($"Expense {id} not found");

        if (!string.IsNullOrWhiteSpace(request.ShopId))
        {
            existing.ShopId = request.ShopId;
        }
        existing.Category = string.IsNullOrWhiteSpace(request.Category) ? "Other" : request.Category;
        existing.Description = request.Description.Trim();
        existing.Amount = request.Amount;
        existing.ExpenseDate = request.ExpenseDate;
        existing.SupplierId = Blank(request.SupplierId);
        existing.SupplierName = Blank(request.SupplierName);
        existing.InvoiceNo = Blank(request.InvoiceNo);
        existing.PaymentMethod = Method(request.PaymentMethod);

        await _expenses.UpdateAsync(existing);
        return MapToDto(existing);
    }

    public async Task DeleteAsync(string id) => await _expenses.DeleteAsync(id);

    private static void Validate(decimal amount, string? description, string? paymentMethod)
    {
        SaleValidator.Money(amount, "Expense amount");
        if (amount == 0 || string.IsNullOrWhiteSpace(description) || description.Length > 2000)
            throw new DomainException("A positive expense and description are required.");
        if (!string.IsNullOrWhiteSpace(paymentMethod) && !PaymentMethods.Contains(paymentMethod))
            throw new DomainException("Invalid expense payment method.");
    }

    private static string? Blank(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    private static string Method(string? value) => string.IsNullOrWhiteSpace(value) ? "CASH" : value;

    private static ExpenseDto MapToDto(Expense e) => new()
    {
        Id = e.Id,
        ShopId = e.ShopId,
        Category = e.Category,
        Description = e.Description,
        Amount = e.Amount,
        ExpenseDate = e.ExpenseDate,
        LinkedProductId = e.LinkedProductId,
        LinkedStockMovementId = e.LinkedStockMovementId,
        SupplierId = e.SupplierId,
        SupplierName = e.SupplierName,
        InvoiceNo = e.InvoiceNo,
        PaymentMethod = e.PaymentMethod,
        AddedBy = e.AddedBy,
        CreatedAt = e.CreatedAt,
        LocalId = e.LocalId,
        SyncStatus = e.SyncStatus
    };
}
