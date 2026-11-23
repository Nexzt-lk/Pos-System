using System.Globalization;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Data;

public static class ReferenceCodes
{
    private static readonly (string Table, string Column, string Prefix)[] Specs =
    [
        ("shops", "shop_code", "SHP"),
        ("users", "user_code", "USR"),
        ("products", "product_code", "PRD")
    ];

    public static void Migrate(SqliteConnection db)
    {
        using var tx = db.BeginTransaction(deferred: false);
        foreach (var (table, column, prefix) in Specs)
        {
            var exists = false;
            using (var info = db.CreateCommand())
            {
                info.Transaction = tx;
                info.CommandText = "PRAGMA table_info(" + table + ")";
                using var reader = info.ExecuteReader();
                while (reader.Read()) if (reader.GetString(1) == column) exists = true;
            }
            if (!exists)
            {
                using var alter = db.CreateCommand();
                alter.Transaction = tx;
                alter.CommandText = "ALTER TABLE " + table + " ADD COLUMN " + column + " TEXT";
                alter.ExecuteNonQuery();
            }
            var rows = new List<(string Id, string? Code)>();
            using (var select = db.CreateCommand())
            {
                select.Transaction = tx;
                select.CommandText = "SELECT id," + column + " FROM " + table + " ORDER BY created_at,id";
                using var reader = select.ExecuteReader();
                while (reader.Read()) rows.Add((reader.GetString(0), reader.IsDBNull(1) ? null : reader.GetString(1)));
            }
            var used = rows.Select(row => row.Code).Where(code => code != null).ToHashSet();
            var next = rows.Select(row => Sequence(row.Code, prefix)).DefaultIfEmpty(0).Max() + 1;
            foreach (var (id, code) in rows.Where(row => string.IsNullOrEmpty(row.Code)))
            {
                string value;
                do value = prefix + "-" + (next++).ToString("D3", CultureInfo.InvariantCulture);
                while (used.Contains(value));
                using var update = db.CreateCommand();
                update.Transaction = tx;
                update.CommandText = "UPDATE " + table + " SET " + column + "=$code WHERE id=$id";
                update.Parameters.AddWithValue("$code", value);
                update.Parameters.AddWithValue("$id", id);
                update.ExecuteNonQuery();
                used.Add(value);
            }
            using var index = db.CreateCommand();
            index.Transaction = tx;
            index.CommandText = "CREATE UNIQUE INDEX IF NOT EXISTS ux_" + table + "_" + column + " ON " + table + "(" + column + ") WHERE " + column + " IS NOT NULL";
            index.ExecuteNonQuery();
        }
        tx.Commit();
    }

    public static string Next(SqliteConnection db, SqliteTransaction tx, string kind)
    {
        var spec = Specs.First(item => item.Table == kind);
        var next = 1;
        using var command = db.CreateCommand();
        command.Transaction = tx;
        command.CommandText = "SELECT " + spec.Column + " FROM " + spec.Table + " WHERE " + spec.Column + " IS NOT NULL";
        using var reader = command.ExecuteReader();
        while (reader.Read()) next = Math.Max(next, Sequence(reader.GetString(0), spec.Prefix) + 1);
        return spec.Prefix + "-" + next.ToString("D3", CultureInfo.InvariantCulture);
    }

    private static int Sequence(string? code, string prefix) =>
        code != null && code.StartsWith(prefix + "-", StringComparison.Ordinal) &&
        int.TryParse(code[(prefix.Length + 1)..], NumberStyles.None, CultureInfo.InvariantCulture, out var value)
            ? value : 0;
}
