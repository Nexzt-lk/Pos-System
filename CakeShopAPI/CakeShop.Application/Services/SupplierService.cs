using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Services;

// Same rules as the desktop suppliersRepo: required shop, name of at least two characters,
// bounded text fields, and soft delete.
public class SupplierService(ISupplierRepository suppliers) : ISupplierService
{
    public async Task<List<SupplierDto>> GetAllAsync(string shopId)
    {
        RequireShop(shopId);
        return (await suppliers.GetAllAsync(shopId)).Select(Map).ToList();
    }

    public async Task<SupplierDto> CreateAsync(SupplierRequest request)
    {
        var shopId = RequireShop(request.ShopId);
        var supplier = Apply(new Supplier { ShopId = shopId, CreatedAt = DateTime.UtcNow.ToString("o") }, request);
        await suppliers.AddAsync(supplier);
        return Map(supplier);
    }

    public async Task<SupplierDto> UpdateAsync(string id, SupplierRequest request)
    {
        var shopId = RequireShop(request.ShopId);
        var supplier = await suppliers.GetByIdAsync(id, shopId) ?? throw new NotFoundException("Supplier not found in this shop.");
        Apply(supplier, request);
        await suppliers.UpdateAsync(supplier);
        return Map(supplier);
    }

    public async Task DeleteAsync(string id, string shopId)
    {
        RequireShop(shopId);
        if (await suppliers.GetByIdAsync(id, shopId) == null) throw new NotFoundException("Supplier not found in this shop.");
        await suppliers.DeactivateAsync(id, shopId);
    }

    private static string RequireShop(string? shopId) =>
        string.IsNullOrWhiteSpace(shopId) ? throw new DomainException("Shop is required.") : shopId;

    private static string Text(string? value, string field, int max)
    {
        var text = value?.Trim() ?? string.Empty;
        if (text.Length > max) throw new DomainException($"Invalid supplier {field}.");
        return text;
    }

    private static Supplier Apply(Supplier supplier, SupplierRequest request)
    {
        var name = Text(request.Name, "name", 200);
        if (name.Length < 2) throw new DomainException("Supplier name must have at least two characters.");
        supplier.Name = name;
        supplier.Phone = Text(request.Phone, "phone", 50);
        supplier.ContactPerson = Text(request.ContactPerson, "contact", 200);
        supplier.Email = Text(request.Email, "email", 254);
        supplier.Address = Text(request.Address, "address", 1000);
        supplier.Notes = Text(request.Notes, "notes", 4000);
        supplier.SyncStatus = "pending";
        return supplier;
    }

    private static SupplierDto Map(Supplier s) => new()
    {
        Id = s.Id, Name = s.Name, Phone = s.Phone, ContactPerson = s.ContactPerson, Email = s.Email,
        Address = s.Address, Notes = s.Notes, CreatedAt = s.CreatedAt, SyncStatus = s.SyncStatus
    };
}
