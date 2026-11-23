using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IOrderService
{
    Task<OrderDto> CreateSaleAsync(CreateSaleRequest request, string? headerIdempotencyKey = null);
    Task<OrderDto?> GetByIdAsync(string id);
    Task<List<OrderDto>> GetAllAsync(int limit = 100, string? shopId = null);
    Task<List<OrderDto>> GetByDateRangeAsync(DateTime fromUtc, DateTime toUtc, string? shopId = null);
}
