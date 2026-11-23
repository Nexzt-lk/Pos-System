using CakeShop.Application.DTOs;
namespace CakeShop.Application.Interfaces;
public interface IInventoryOperations
{
    Task<InventoryOperationResult> SaveAsync(InventoryOperationRequest request);
}
