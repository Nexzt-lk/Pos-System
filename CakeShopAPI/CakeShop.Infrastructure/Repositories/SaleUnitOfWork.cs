using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Domain.Entities;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;
using System.Globalization;

namespace CakeShop.Infrastructure.Repositories;

public sealed class SaleUnitOfWorkFactory(ISqliteConnectionFactory factory, BusinessTime time) : ISaleUnitOfWorkFactory
{
    public ISaleUnitOfWork Begin() => new SaleUnitOfWork(factory.CreateConnection(), time);
}
internal sealed class SaleUnitOfWork : ISaleUnitOfWork
{
    private readonly SqliteConnection _connection;
    private readonly SqliteTransaction _transaction;
    private readonly BusinessTime _time;
    public SaleUnitOfWork(SqliteConnection connection, BusinessTime time)
    {
        _connection = connection;
        _time = time;
        try { _transaction = connection.BeginTransaction(deferred: false); }
        catch { connection.Dispose(); throw; }
    }
    private SqliteCommand Command(string sql)
    {
        var command = _connection.CreateCommand();
        command.Transaction = _transaction;
        command.CommandText = sql;
        return command;
    }
    public async Task<Order?> FindOrderAsync(string key)
    {
        Order? order;
        using (var cmd = Command("SELECT * FROM orders WHERE local_id=$key;"))
        {
            cmd.Parameters.AddWithValue("$key", key);
            using var reader = await cmd.ExecuteReaderAsync();
            order = await reader.ReadAsync() ? OrderRepository.MapOrder(reader) : null;
        }
        if (order != null) await OrderRepository.AttachItemsAndPayments(_connection, order, _transaction);
        return order;
    }
    public async Task<Product?> GetProductAsync(string id)
    {
        using var cmd = Command("SELECT * FROM products WHERE id=$id;");
        cmd.Parameters.AddWithValue("$id", id);
        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? ProductRepository.Map(reader) : null;
    }
    public async Task<string> NextNumberAsync(string shopId, string terminal, DateTime utcNow)
    {
        var prefix = $"ORD-{_time.Local(utcNow).ToString("yyyyMMdd", CultureInfo.InvariantCulture)}-";
        using var cmd = Command(@"
            INSERT INTO order_counters(prefix,last_seq)
            VALUES ($prefix, COALESCE((SELECT MAX(CAST(substr(order_no,length($prefix)+1) AS INTEGER))
                FROM orders WHERE substr(order_no,1,length($prefix))=$prefix),0)+1)
            ON CONFLICT(prefix) DO UPDATE SET last_seq=last_seq+1 RETURNING last_seq;");
        cmd.Parameters.AddWithValue("$prefix", prefix);
        var sequence = Convert.ToInt64(await cmd.ExecuteScalarAsync());
        return $"{prefix}{sequence:D4}";
    }
    public async Task DecrementStockAsync(Order order, OrderItem item)
    {
        decimal after;
        using (var cmd = Command(@"UPDATE inventory SET quantity=ROUND(quantity-$qty,3), updated_at=$now, sync_status='pending'
            WHERE product_id=$id AND quantity >= $qty RETURNING quantity;"))
        {
            cmd.Parameters.AddWithValue("$qty", (double)item.Quantity);
            cmd.Parameters.AddWithValue("$id", item.ProductId);
            cmd.Parameters.AddWithValue("$now", order.CreatedAt.ToString("o"));
            var value = await cmd.ExecuteScalarAsync();
            if (value == null) throw new ConflictException($"Insufficient stock for {item.ProductName}.");
            after = Convert.ToDecimal(value, CultureInfo.InvariantCulture);
        }
        using var movement = Command(@"INSERT INTO stock_movements
            (id,product_id,shop_id,type,quantity,quantity_before,quantity_after,reference_id,note,created_at,sync_status)
            VALUES ($id,$product,$shop,'SALE',$quantity,$before,$after,$order,$note,$now,'pending');");
        movement.Parameters.AddWithValue("$id", Guid.NewGuid().ToString());
        movement.Parameters.AddWithValue("$product", item.ProductId);
        movement.Parameters.AddWithValue("$shop", order.ShopId);
        movement.Parameters.AddWithValue("$quantity", item.Quantity);
        movement.Parameters.AddWithValue("$before", after + item.Quantity);
        movement.Parameters.AddWithValue("$after", after);
        movement.Parameters.AddWithValue("$order", order.Id);
        movement.Parameters.AddWithValue("$note", $"Sale {order.OrderNo}; cashier {order.CashierId}");
        movement.Parameters.AddWithValue("$now", order.CreatedAt.ToString("o"));
        await movement.ExecuteNonQueryAsync();
    }
    public Task SaveAsync(Order order) => OrderRepository.SaveAsync(_connection, _transaction, order);
    public void Commit() => _transaction.Commit();
    public void Dispose() { _transaction.Dispose(); _connection.Dispose(); }
}
