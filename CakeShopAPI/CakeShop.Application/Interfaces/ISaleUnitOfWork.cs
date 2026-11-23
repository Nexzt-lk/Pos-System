using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;

public interface ISaleUnitOfWorkFactory
{
    ISaleUnitOfWork Begin();
}
public interface ISaleUnitOfWork : IDisposable
{
    Task<Order?> FindOrderAsync(string key);
    Task<Product?> GetProductAsync(string id);
    Task<string> NextNumberAsync(string shopId, string terminal, DateTime utcNow);
    Task DecrementStockAsync(Order order, OrderItem item);
    Task SaveAsync(Order order);
    void Commit();
}
