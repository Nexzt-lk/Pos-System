using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;

public interface ISupplierRepository
{
    Task<List<Supplier>> GetAllAsync(string shopId);
    Task<Supplier?> GetByIdAsync(string id, string shopId);
    Task AddAsync(Supplier supplier);
    Task UpdateAsync(Supplier supplier);
    Task DeactivateAsync(string id, string shopId);
}

public interface ISupplierService
{
    Task<List<SupplierDto>> GetAllAsync(string shopId);
    Task<SupplierDto> CreateAsync(SupplierRequest request);
    Task<SupplierDto> UpdateAsync(string id, SupplierRequest request);
    Task DeleteAsync(string id, string shopId);
}
