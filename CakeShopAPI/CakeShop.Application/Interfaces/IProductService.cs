using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IProductService
{
    Task<List<ProductDto>> GetAllAsync(bool includeInactive = false, string? shopId = null);
    Task<ProductDto?> GetByBarcodeAsync(string barcode, string? shopId = null);
    Task<ProductDto> CreateAsync(CreateProductRequest request);
    Task UpdateAsync(string id, UpdateProductRequest request);
    Task DeleteAsync(string id);
}
