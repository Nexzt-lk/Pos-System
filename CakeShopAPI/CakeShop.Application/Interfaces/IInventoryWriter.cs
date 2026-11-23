using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IInventoryWriter { Task RecordAsync(StockMovement movement); }
