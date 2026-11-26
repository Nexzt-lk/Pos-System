using System.Globalization;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

public class CashSessionRepository(ISqliteConnectionFactory factory) : ICashSessionRepository
{
    public async Task<CashSession?> GetByDateAsync(string shopId, string date, string terminalId)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM cash_sessions WHERE shop_id=$shop AND session_date=$date AND terminal_id=$terminal LIMIT 1;";
        cmd.Parameters.AddWithValue("$shop", shopId);
        cmd.Parameters.AddWithValue("$date", date);
        cmd.Parameters.AddWithValue("$terminal", terminalId);
        using var reader = await cmd.ExecuteReaderAsync();
        return await reader.ReadAsync() ? Map(reader) : null;
    }

    public async Task<List<CashSession>> GetRecentAsync(string shopId, int limit)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        cmd.CommandText = "SELECT * FROM cash_sessions WHERE shop_id=$shop ORDER BY session_date DESC, created_at DESC LIMIT $limit;";
        cmd.Parameters.AddWithValue("$shop", shopId);
        cmd.Parameters.AddWithValue("$limit", limit);
        using var reader = await cmd.ExecuteReaderAsync();
        var result = new List<CashSession>();
        while (await reader.ReadAsync()) result.Add(Map(reader));
        return result;
    }

    public async Task<bool> TryAddAsync(CashSession s)
    {
        using var connection = factory.CreateConnection();
        using var cmd = connection.CreateCommand();
        // The UNIQUE(shop_id,session_date,terminal_id) constraint makes this race-free.
        cmd.CommandText = @"INSERT OR IGNORE INTO cash_sessions
            (id,shop_id,session_date,terminal_id,cashier_id,cashier_name,opening_float,notes,created_at,sync_status)
            VALUES ($id,$shop,$date,$terminal,$cashier,$name,$float,$notes,$created,'pending');";
        cmd.Parameters.AddWithValue("$id", s.Id);
        cmd.Parameters.AddWithValue("$shop", s.ShopId);
        cmd.Parameters.AddWithValue("$date", s.SessionDate);
        cmd.Parameters.AddWithValue("$terminal", s.TerminalId);
        cmd.Parameters.AddWithValue("$cashier", (object?)s.CashierId ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$name", (object?)s.CashierName ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$float", s.OpeningFloat.ToString("0.00", CultureInfo.InvariantCulture));
        cmd.Parameters.AddWithValue("$notes", (object?)s.Notes ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$created", s.CreatedAt);
        return await cmd.ExecuteNonQueryAsync() == 1;
    }

    private static string? Str(SqliteDataReader r, string column)
    {
        var i = r.GetOrdinal(column);
        return r.IsDBNull(i) ? null : r.GetString(i);
    }

    private static CashSession Map(SqliteDataReader r) => new()
    {
        Id = Str(r, "id")!, ShopId = Str(r, "shop_id") ?? string.Empty, SessionDate = Str(r, "session_date")!,
        TerminalId = Str(r, "terminal_id")!, CashierId = Str(r, "cashier_id"), CashierName = Str(r, "cashier_name"),
        OpeningFloat = decimal.TryParse(Str(r, "opening_float"), NumberStyles.Number, CultureInfo.InvariantCulture, out var f) ? f : 0m,
        Notes = Str(r, "notes"), CreatedAt = Str(r, "created_at") ?? string.Empty, SyncStatus = Str(r, "sync_status") ?? "pending"
    };
}
