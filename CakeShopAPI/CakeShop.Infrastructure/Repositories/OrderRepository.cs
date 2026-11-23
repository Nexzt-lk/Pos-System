
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

public class OrderRepository : IOrderRepository
{
    private readonly ISqliteConnectionFactory _factory;
    public OrderRepository(ISqliteConnectionFactory factory) => _factory = factory;

    internal static async Task SaveAsync(SqliteConnection connection, SqliteTransaction transaction, Order order)
    {
            using (var cmd = connection.CreateCommand())
            {
                cmd.Transaction = transaction;
                cmd.CommandText = @"
                    INSERT INTO orders
                        (id, order_no, cashier_id, shop_id, subtotal, discount_type, discount_amount,
                         tax_amount, total_amount, status, note, created_at, local_id, sync_status)
                    VALUES
                        ($id, $orderNo, $cashierId, $shopId, $subtotal, $discType, $discAmt,
                         $tax, $total, $status, $note, $created, $localId, 'pending');";
                cmd.Parameters.AddWithValue("$id", order.Id);
                cmd.Parameters.AddWithValue("$orderNo", order.OrderNo);
                cmd.Parameters.AddWithValue("$cashierId", (object?)order.CashierId ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$shopId", string.IsNullOrWhiteSpace(order.ShopId) ? "b0000000-0000-0000-0000-000000000001" : order.ShopId);
                cmd.Parameters.AddWithValue("$subtotal", order.Subtotal);
                cmd.Parameters.AddWithValue("$discType", (object?)order.DiscountType ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$discAmt", order.DiscountAmount);
                cmd.Parameters.AddWithValue("$tax", order.TaxAmount);
                cmd.Parameters.AddWithValue("$total", order.TotalAmount);
                cmd.Parameters.AddWithValue("$status", order.Status);
                cmd.Parameters.AddWithValue("$note", (object?)order.Note ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$created", order.CreatedAt.ToString("o"));
                cmd.Parameters.AddWithValue("$localId", order.LocalId);
                await cmd.ExecuteNonQueryAsync();
            }

            foreach (var item in order.Items)
            {
                using var cmd = connection.CreateCommand();
                cmd.Transaction = transaction;
                cmd.CommandText = @"
                    INSERT INTO order_items
                        (id, order_id, product_id, product_name, item_code, unit_price,
                         cost_price, quantity, discount, subtotal)
                    VALUES
                        ($id, $orderId, $pid, $pname, $code, $price, $cost, $qty, $disc, $subtotal);";
                cmd.Parameters.AddWithValue("$id", item.Id);
                cmd.Parameters.AddWithValue("$orderId", order.Id);
                cmd.Parameters.AddWithValue("$pid", item.ProductId);
                cmd.Parameters.AddWithValue("$pname", item.ProductName);
                cmd.Parameters.AddWithValue("$code", (object?)item.ItemCode ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$price", item.UnitPrice);
                cmd.Parameters.AddWithValue("$cost", (object?)item.CostPrice ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$qty", item.Quantity);
                cmd.Parameters.AddWithValue("$disc", item.Discount);
                cmd.Parameters.AddWithValue("$subtotal", item.Subtotal);
                await cmd.ExecuteNonQueryAsync();
            }

            foreach (var payment in order.Payments)
            {
                using var cmd = connection.CreateCommand();
                cmd.Transaction = transaction;
                cmd.CommandText = @"
                    INSERT INTO payments
                        (id, order_id, method, amount, cash_given, change_given, reference_no, created_at)
                    VALUES
                        ($id, $orderId, $method, $amount, $cashGiven, $change, $ref, $created);";
                cmd.Parameters.AddWithValue("$id", payment.Id);
                cmd.Parameters.AddWithValue("$orderId", order.Id);
                cmd.Parameters.AddWithValue("$method", payment.Method);
                cmd.Parameters.AddWithValue("$amount", payment.Amount);
                cmd.Parameters.AddWithValue("$cashGiven", (object?)payment.CashGiven ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$change", (object?)payment.ChangeGiven ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$ref", (object?)payment.ReferenceNo ?? DBNull.Value);
                cmd.Parameters.AddWithValue("$created", payment.CreatedAt.ToString("o"));
                await cmd.ExecuteNonQueryAsync();
            }

    }

    public async Task<Order?> GetByIdAsync(string id)
    {
        using var connection = _factory.CreateConnection();

        Order? order = null;
        using (var cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SELECT * FROM orders WHERE id = $id;";
            cmd.Parameters.AddWithValue("$id", id);
            using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync())
                order = MapOrder(reader);
        }
        if (order == null) return null;

        await AttachItemsAndPayments(connection, order);
        return order;
    }

    public async Task<Order?> GetByLocalIdAsync(string localId)
    {
        using var connection = _factory.CreateConnection();

        Order? order = null;
        using (var cmd = connection.CreateCommand())
        {
            cmd.CommandText = "SELECT * FROM orders WHERE local_id = $localId;";
            cmd.Parameters.AddWithValue("$localId", localId);
            using var reader = await cmd.ExecuteReaderAsync();
            if (await reader.ReadAsync())
                order = MapOrder(reader);
        }
        if (order == null) return null;

        await AttachItemsAndPayments(connection, order);
        return order;
    }

    public async Task<List<Order>> GetByDateRangeAsync(DateTime fromUtc, DateTime toUtc, string? shopId = null, int limit = 1000)
    {
        using var connection = _factory.CreateConnection();
        var orders = new List<Order>();

        using (var cmd = connection.CreateCommand())
        {
            var sql = "SELECT * FROM orders WHERE julianday(created_at) >= julianday($from) AND julianday(created_at) < julianday($to)";
            if (!string.IsNullOrWhiteSpace(shopId))
            {
                sql += " AND shop_id = $shopId";
                cmd.Parameters.AddWithValue("$shopId", shopId);
            }
            sql += " ORDER BY julianday(created_at) DESC LIMIT $limit;";
            cmd.Parameters.AddWithValue("$limit", Math.Clamp(limit,1,1000));
            cmd.CommandText = sql;
            cmd.Parameters.AddWithValue("$from", fromUtc.ToString("o"));
            cmd.Parameters.AddWithValue("$to", toUtc.ToString("o"));
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
                orders.Add(MapOrder(reader));
        }

        await AttachMany(connection, orders);

        return orders;
    }

    public async Task<List<Order>> GetAllAsync(int limit = 100, string? shopId = null)
    {
        using var connection = _factory.CreateConnection();
        var orders = new List<Order>();

        using (var cmd = connection.CreateCommand())
        {
            var sql = "SELECT * FROM orders WHERE 1=1";
            if (!string.IsNullOrWhiteSpace(shopId))
            {
                sql += " AND shop_id = $shopId";
                cmd.Parameters.AddWithValue("$shopId", shopId);
            }
            sql += " ORDER BY created_at DESC LIMIT $limit;";
            cmd.CommandText = sql;
            cmd.Parameters.AddWithValue("$limit", Math.Clamp(limit, 1, 1000));
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
                orders.Add(MapOrder(reader));
        }

        await AttachMany(connection, orders);

        return orders;
    }

    internal static Task AttachItemsAndPayments(SqliteConnection connection, Order order, SqliteTransaction? transaction = null)
        => AttachMany(connection, new List<Order> { order }, transaction);

    private static async Task AttachMany(SqliteConnection connection, List<Order> orders, SqliteTransaction? transaction = null)
    {
        var lookup = orders.ToDictionary(o => o.Id);
        foreach (var batch in orders.Chunk(400))
        {
            var ids = string.Join(",", Enumerable.Range(0, batch.Length).Select(i => $"$p{i}"));
        using (var cmd = connection.CreateCommand())
        {
            cmd.Transaction = transaction;
            cmd.CommandText = $"SELECT * FROM order_items WHERE order_id IN ({ids});";
            for (int i = 0; i < batch.Length; i++) cmd.Parameters.AddWithValue($"$p{i}", batch[i].Id);
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                lookup[reader.GetString(reader.GetOrdinal("order_id"))].Items.Add(new OrderItem
                {
                    Id = reader.GetString(reader.GetOrdinal("id")),
                    OrderId = reader.GetString(reader.GetOrdinal("order_id")),
                    ProductId = reader.GetString(reader.GetOrdinal("product_id")),
                    ProductName = reader.GetString(reader.GetOrdinal("product_name")),
                    ItemCode = reader.IsDBNull(reader.GetOrdinal("item_code")) ? null : reader.GetString(reader.GetOrdinal("item_code")),
                    UnitPrice = reader.GetDecimal(reader.GetOrdinal("unit_price")),
                    CostPrice = reader.IsDBNull(reader.GetOrdinal("cost_price")) ? null : reader.GetDecimal(reader.GetOrdinal("cost_price")),
                    Quantity = reader.GetDecimal(reader.GetOrdinal("quantity")),
                    Discount = reader.GetDecimal(reader.GetOrdinal("discount")),
                    Subtotal = reader.GetDecimal(reader.GetOrdinal("subtotal"))
                });
            }
        }

        using (var cmd = connection.CreateCommand())
        {
            cmd.Transaction = transaction;
            cmd.CommandText = $"SELECT * FROM payments WHERE order_id IN ({ids});";
            for (int i = 0; i < batch.Length; i++) cmd.Parameters.AddWithValue($"$p{i}", batch[i].Id);
            using var reader = await cmd.ExecuteReaderAsync();
            while (await reader.ReadAsync())
            {
                lookup[reader.GetString(reader.GetOrdinal("order_id"))].Payments.Add(new Payment
                {
                    Id = reader.GetString(reader.GetOrdinal("id")),
                    OrderId = reader.GetString(reader.GetOrdinal("order_id")),
                    Method = reader.GetString(reader.GetOrdinal("method")),
                    Amount = reader.GetDecimal(reader.GetOrdinal("amount")),
                    CashGiven = reader.IsDBNull(reader.GetOrdinal("cash_given")) ? null : reader.GetDecimal(reader.GetOrdinal("cash_given")),
                    ChangeGiven = reader.IsDBNull(reader.GetOrdinal("change_given")) ? null : reader.GetDecimal(reader.GetOrdinal("change_given")),
                    ReferenceNo = reader.IsDBNull(reader.GetOrdinal("reference_no")) ? null : reader.GetString(reader.GetOrdinal("reference_no"))
                });
            }
        }
        }
    }

    internal static Order MapOrder(SqliteDataReader r) => new()
    {
        Id = r.GetString(r.GetOrdinal("id")),
        ShopId = r.IsDBNull(r.GetOrdinal("shop_id")) ? "b0000000-0000-0000-0000-000000000001" : r.GetString(r.GetOrdinal("shop_id")),
        OrderNo = r.GetString(r.GetOrdinal("order_no")),
        CashierId = r.IsDBNull(r.GetOrdinal("cashier_id")) ? null : r.GetString(r.GetOrdinal("cashier_id")),
        Subtotal = r.GetDecimal(r.GetOrdinal("subtotal")),
        DiscountType = r.IsDBNull(r.GetOrdinal("discount_type")) ? null : r.GetString(r.GetOrdinal("discount_type")),
        DiscountAmount = r.GetDecimal(r.GetOrdinal("discount_amount")),
        TaxAmount = r.GetDecimal(r.GetOrdinal("tax_amount")),
        TotalAmount = r.GetDecimal(r.GetOrdinal("total_amount")),
        Status = r.GetString(r.GetOrdinal("status")),
        Note = r.IsDBNull(r.GetOrdinal("note")) ? null : r.GetString(r.GetOrdinal("note")),
        CreatedAt = CakeShop.Application.Services.BusinessTime.ParseUtc(r.GetString(r.GetOrdinal("created_at"))),
        LocalId = r.IsDBNull(r.GetOrdinal("local_id")) ? string.Empty : r.GetString(r.GetOrdinal("local_id")),
        SyncStatus = r.IsDBNull(r.GetOrdinal("sync_status")) ? "pending" : r.GetString(r.GetOrdinal("sync_status"))
    };
}