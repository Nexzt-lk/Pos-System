using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Domain.Entities;
using CakeShop.Domain.Enums;
using CakeShop.Infrastructure.Data;
namespace CakeShop.Infrastructure.Repositories;

public sealed class InventoryWriter(ISqliteConnectionFactory factory) : IInventoryWriter
{
    public async Task RecordAsync(StockMovement movement)
    {
        using var db = factory.CreateConnection();
        using var tx = db.BeginTransaction(deferred: false);
        using var cmd = db.CreateCommand(); cmd.Transaction = tx;
        cmd.CommandText = "SELECT shop_id FROM products WHERE id=$product AND is_active=1;";
        cmd.Parameters.AddWithValue("$product", movement.ProductId);
        var shop = await cmd.ExecuteScalarAsync() as string ?? throw new NotFoundException("Product not found.");
        cmd.CommandText = "SELECT quantity FROM inventory WHERE product_id=$product;";
        movement.QuantityBefore = Convert.ToDecimal(await cmd.ExecuteScalarAsync() ?? 0);
        var delta = movement.Type switch
        {
            StockMovementType.In or StockMovementType.Return => movement.Quantity,
            StockMovementType.Out or StockMovementType.Damage => -movement.Quantity,
            StockMovementType.Adjust => movement.Quantity - movement.QuantityBefore,
            _ => throw new DomainException("Sales must be recorded through checkout.")
        };
        movement.QuantityAfter = movement.QuantityBefore + delta;
        if (movement.QuantityAfter < 0) throw new ConflictException("Insufficient stock for this movement.");
        cmd.CommandText = @"INSERT INTO inventory(id,product_id,shop_id,quantity,min_quantity,updated_at,sync_status)
            VALUES ($id,$product,$shop,$after,5,$now,'pending')
            ON CONFLICT(product_id) DO UPDATE SET quantity=$after, updated_at=$now, sync_status='pending';";
        cmd.Parameters.AddWithValue("$id", Guid.NewGuid().ToString());
        cmd.Parameters.AddWithValue("$shop", shop);
        cmd.Parameters.AddWithValue("$after", movement.QuantityAfter);
        cmd.Parameters.AddWithValue("$now", movement.CreatedAt.ToString("o"));
        await cmd.ExecuteNonQueryAsync();
        cmd.Parameters["$id"].Value = movement.Id;
        cmd.CommandText = @"INSERT INTO stock_movements
            (id,product_id,shop_id,type,quantity,quantity_before,quantity_after,note,cost_per_unit,done_by,created_at,sync_status)
            VALUES ($id,$product,$shop,$type,$qty,$before,$after,$note,$cost,$by,$now,'pending');";
        cmd.Parameters.AddWithValue("$type", movement.Type.ToString().ToUpperInvariant());
        cmd.Parameters.AddWithValue("$qty", movement.Quantity);
        cmd.Parameters.AddWithValue("$before", movement.QuantityBefore);
        cmd.Parameters.AddWithValue("$note", (object?)movement.Note ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$cost", (object?)movement.CostPerUnit ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$by", (object?)movement.DoneBy ?? DBNull.Value);
        await cmd.ExecuteNonQueryAsync();
        tx.Commit();
    }
}
