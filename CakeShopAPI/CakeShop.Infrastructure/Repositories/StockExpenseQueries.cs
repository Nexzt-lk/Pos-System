using System.Globalization;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

internal static class Cells
{
    public static string Text(SqliteDataReader r, string column, string fallback = "")
    {
        var i = r.GetOrdinal(column);
        return r.IsDBNull(i) ? fallback : Convert.ToString(r.GetValue(i), CultureInfo.InvariantCulture) ?? fallback;
    }
    public static string? NullableText(SqliteDataReader r, string column)
    {
        var i = r.GetOrdinal(column);
        return r.IsDBNull(i) ? null : Convert.ToString(r.GetValue(i), CultureInfo.InvariantCulture);
    }
    // Money is stored as TEXT; quantities are REAL. Both parse invariantly.
    public static decimal Number(SqliteDataReader r, string column)
    {
        var i = r.GetOrdinal(column);
        if (r.IsDBNull(i)) return 0m;
        var value = r.GetValue(i);
        return value is string s
            ? decimal.TryParse(s, NumberStyles.Number, CultureInfo.InvariantCulture, out var d) ? d : 0m
            : Convert.ToDecimal(value, CultureInfo.InvariantCulture);
    }
}

public class StockQueries(ISqliteConnectionFactory factory) : IStockQueries
{
    public async Task<List<LowStockDto>> GetLowStockAsync(string shopId)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = @"
            SELECT p.id AS product_id, p.name AS product_name, p.unit,
                   COALESCE(i.quantity,0) AS current_stock, COALESCE(i.min_quantity,5) AS min_quantity
            FROM products p
            LEFT JOIN inventory i ON p.id=i.product_id AND (i.shop_id=p.shop_id OR i.shop_id IS NULL)
            WHERE p.track_inventory=1 AND p.is_active=1 AND p.shop_id=$shop
              AND COALESCE(i.quantity,0) <= COALESCE(i.min_quantity,5)
            ORDER BY current_stock ASC;";
        cmd.Parameters.AddWithValue("$shop", shopId);
        using var r = await cmd.ExecuteReaderAsync();
        var result = new List<LowStockDto>();
        while (await r.ReadAsync())
            result.Add(new LowStockDto
            {
                ProductId = Cells.Text(r, "product_id"),
                ProductName = Cells.Text(r, "product_name"),
                Unit = Cells.Text(r, "unit", "pcs"),
                CurrentStock = Cells.Number(r, "current_stock"),
                MinQuantity = Cells.Number(r, "min_quantity")
            });
        return result;
    }

    public async Task<List<StockPurchaseDto>> GetPurchasesAsync(StockPurchaseFilter f)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        var sql = @"
            SELECT sm.id, sm.product_id, p.name AS product_name, p.barcode AS item_code, p.unit, sm.type,
                   sm.quantity, sm.quantity_before, sm.quantity_after,
                   COALESCE(sm.cost_per_unit, p.cost_price, 0) AS cost_per_unit,
                   COALESCE(sm.total_cost, sm.quantity * COALESCE(sm.cost_per_unit, p.cost_price, 0)) AS total_cost,
                   sm.supplier_id, COALESCE(sm.supplier_name, s.name, 'Direct Purchase') AS supplier_name,
                   sm.invoice_no, COALESCE(sm.payment_method,'CASH') AS payment_method, sm.note, sm.done_by, sm.created_at
            FROM stock_movements sm
            LEFT JOIN products p ON sm.product_id=p.id
            LEFT JOIN suppliers s ON sm.supplier_id=s.id
            WHERE UPPER(sm.type)='IN' AND (sm.shop_id=$shop OR p.shop_id=$shop)";
        cmd.Parameters.AddWithValue("$shop", f.ShopId ?? string.Empty);
        if (f.From != null) { sql += " AND substr(sm.created_at,1,10) >= $from"; cmd.Parameters.AddWithValue("$from", f.From); }
        if (f.To != null) { sql += " AND substr(sm.created_at,1,10) <= $to"; cmd.Parameters.AddWithValue("$to", f.To); }
        if (!string.IsNullOrWhiteSpace(f.ProductId) && f.ProductId != "all") { sql += " AND sm.product_id=$product"; cmd.Parameters.AddWithValue("$product", f.ProductId); }
        if (!string.IsNullOrWhiteSpace(f.SupplierId) && f.SupplierId != "all")
        {
            sql += " AND (sm.supplier_id=$supplier OR LOWER(sm.supplier_name)=LOWER($supplier))";
            cmd.Parameters.AddWithValue("$supplier", f.SupplierId);
        }
        if (!string.IsNullOrWhiteSpace(f.Search))
        {
            sql += " AND (p.name LIKE $term OR sm.supplier_name LIKE $term OR sm.invoice_no LIKE $term OR sm.note LIKE $term)";
            cmd.Parameters.AddWithValue("$term", "%" + f.Search.Trim() + "%");
        }
        cmd.CommandText = sql + " ORDER BY sm.created_at DESC;";
        using var r = await cmd.ExecuteReaderAsync();
        var result = new List<StockPurchaseDto>();
        while (await r.ReadAsync())
            result.Add(new StockPurchaseDto
            {
                Id = Cells.Text(r, "id"),
                ProductId = Cells.Text(r, "product_id"),
                ProductName = Cells.Text(r, "product_name", "Unknown Product"),
                ItemCode = Cells.Text(r, "item_code"),
                Unit = Cells.Text(r, "unit", "pcs"),
                Type = Cells.Text(r, "type", "IN"),
                Quantity = Cells.Number(r, "quantity"),
                QuantityBefore = Cells.Number(r, "quantity_before"),
                QuantityAfter = Cells.Number(r, "quantity_after"),
                CostPerUnit = Cells.Number(r, "cost_per_unit"),
                TotalCost = Cells.Number(r, "total_cost"),
                SupplierId = Cells.Text(r, "supplier_id"),
                SupplierName = Cells.Text(r, "supplier_name", "Direct Purchase"),
                InvoiceNo = Cells.Text(r, "invoice_no"),
                PaymentMethod = Cells.Text(r, "payment_method", "CASH"),
                Note = Cells.Text(r, "note"),
                DoneBy = Cells.Text(r, "done_by", "Owner"),
                CreatedAt = Cells.Text(r, "created_at")
            });
        return result;
    }
}

public class ExpenseQueries(ISqliteConnectionFactory factory) : IExpenseQueries
{
    public async Task<ExpenseDetailDto?> GetByIdAsync(string id, string shopId)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM expenses WHERE id=$id AND shop_id=$shop LIMIT 1;";
        cmd.Parameters.AddWithValue("$id", id);
        cmd.Parameters.AddWithValue("$shop", shopId);
        using var r = await cmd.ExecuteReaderAsync();
        if (!await r.ReadAsync()) return null;
        var date = Cells.Text(r, "expense_date");
        return new ExpenseDetailDto
        {
            Id = Cells.Text(r, "id"),
            ShopId = Cells.Text(r, "shop_id", shopId),
            Category = Cells.Text(r, "category", "Other"),
            Description = Cells.Text(r, "description"),
            Amount = Cells.Number(r, "amount"),
            ExpenseDate = date.Length >= 10 ? date[..10] : date,
            LinkedProductId = Cells.NullableText(r, "linked_product_id"),
            LinkedStockMovementId = Cells.NullableText(r, "linked_stock_movement_id"),
            SupplierId = Cells.NullableText(r, "supplier_id"),
            SupplierName = Cells.NullableText(r, "supplier_name"),
            InvoiceNo = Cells.NullableText(r, "invoice_no"),
            PaymentMethod = Cells.Text(r, "payment_method", "CASH"),
            AddedBy = Cells.Text(r, "added_by", "Cashier"),
            CreatedAt = Cells.Text(r, "created_at"),
            LocalId = Cells.Text(r, "local_id"),
            SyncStatus = Cells.Text(r, "sync_status", "pending")
        };
    }

    public async Task<ExpenseSummaryDto> GetSummaryAsync(string shopId, string? from, string? to, string today, string monthPrefix)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT category, amount, substr(expense_date,1,10) AS day FROM expenses WHERE shop_id=$shop;";
        cmd.Parameters.AddWithValue("$shop", shopId);
        using var r = await cmd.ExecuteReaderAsync();
        var summary = new ExpenseSummaryDto();
        var byCategory = new Dictionary<string, ExpenseCategoryTotalDto>();
        // Amounts are summed as decimals here because SQLite would add the TEXT values as floating point.
        while (await r.ReadAsync())
        {
            var amount = Cells.Number(r, "amount");
            var day = Cells.Text(r, "day");
            if (day == today) { summary.TodayTotal += amount; summary.TodayCount++; }
            if (day.StartsWith(monthPrefix, StringComparison.Ordinal)) summary.MonthTotal += amount;
            if ((from != null && string.CompareOrdinal(day, from) < 0) || (to != null && string.CompareOrdinal(day, to) > 0)) continue;
            summary.TotalAmount += amount; summary.Count++;
            if (amount > summary.MaxAmount) summary.MaxAmount = amount;
            var category = Cells.Text(r, "category", "Other");
            if (!byCategory.TryGetValue(category, out var row)) byCategory[category] = row = new ExpenseCategoryTotalDto { Category = category };
            row.Total += amount; row.Count++;
        }
        summary.AvgAmount = summary.Count == 0 ? 0m : summary.TotalAmount / summary.Count;
        summary.CategoryBreakdown = byCategory.Values.OrderByDescending(c => c.Total).ToList();
        return summary;
    }
}
