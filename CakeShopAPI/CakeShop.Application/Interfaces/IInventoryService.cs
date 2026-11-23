using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IInventoryService
{
    Task<StockMovementDto> RecordMovementAsync(RecordStockMovementRequest request);
    Task<List<StockMovementDto>> GetMovementsByProductAsync(string productId);
}
