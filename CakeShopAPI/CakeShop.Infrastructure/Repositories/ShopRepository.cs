using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

public class ShopRepository : IShopRepository
{
    private readonly ISqliteConnectionFactory _factory;
    public ShopRepository(ISqliteConnectionFactory factory) => _factory = factory;

    public async Task<Shop?> GetCurrentShopAsync(string? shopId = null)
    {
        using var connection = _factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM shops WHERE ($shop IS NULL OR id=$shop) LIMIT 1;";
        cmd.Parameters.AddWithValue("$shop", (object?)shopId ?? DBNull.Value);
        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Map(reader) : null;
    }

    public async Task UpsertAsync(Shop shop)
    {
        using var connection = _factory.CreateConnection();
        using var tx = connection.BeginTransaction(deferred: false);
        shop.ShopCode ??= ReferenceCodes.Next(connection, tx, "shops");
        using var cmd = connection.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = @"
            INSERT INTO shops (id, shop_code, name, branch_code, address, phone, email, currency, receipt_footer, created_at, updated_at)
            VALUES ($id, $shopCode, $name, $code, $address, $phone, $email, $currency, $footer, $created, $updated)
            ON CONFLICT(id) DO UPDATE SET
                shop_code = COALESCE(shops.shop_code, excluded.shop_code),
                name = $name,
                branch_code = $code,
                address = $address,
                phone = $phone,
                email = $email,
                currency = $currency,
                receipt_footer = $footer,
                updated_at = $updated;";

        cmd.Parameters.AddWithValue("$id", shop.Id);
        cmd.Parameters.AddWithValue("$shopCode", shop.ShopCode);
        cmd.Parameters.AddWithValue("$name", shop.Name);
        cmd.Parameters.AddWithValue("$code", shop.BranchCode);
        cmd.Parameters.AddWithValue("$address", (object?)shop.Address ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$phone", (object?)shop.Phone ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$email", (object?)shop.Email ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$currency", shop.Currency);
        cmd.Parameters.AddWithValue("$footer", shop.ReceiptFooter);
        cmd.Parameters.AddWithValue("$created", shop.CreatedAt.ToString("o"));
        cmd.Parameters.AddWithValue("$updated", shop.UpdatedAt.ToString("o"));
        await cmd.ExecuteNonQueryAsync();
        tx.Commit();
    }

    private static Shop Map(SqliteDataReader r) => new()
    {
        Id = r.GetString(r.GetOrdinal("id")),
        ShopCode = r.IsDBNull(r.GetOrdinal("shop_code")) ? null : r.GetString(r.GetOrdinal("shop_code")),
        Name = r.GetString(r.GetOrdinal("name")),
        BranchCode = r.GetString(r.GetOrdinal("branch_code")),
        Address = r.IsDBNull(r.GetOrdinal("address")) ? null : r.GetString(r.GetOrdinal("address")),
        Phone = r.IsDBNull(r.GetOrdinal("phone")) ? null : r.GetString(r.GetOrdinal("phone")),
        Email = r.IsDBNull(r.GetOrdinal("email")) ? null : r.GetString(r.GetOrdinal("email")),
        Currency = r.GetString(r.GetOrdinal("currency")),
        ReceiptFooter = r.GetString(r.GetOrdinal("receipt_footer")),
        CreatedAt = CakeShop.Application.Services.BusinessTime.ParseUtc(r.GetString(r.GetOrdinal("created_at"))),
        UpdatedAt = CakeShop.Application.Services.BusinessTime.ParseUtc(r.GetString(r.GetOrdinal("updated_at")))
    };
}
