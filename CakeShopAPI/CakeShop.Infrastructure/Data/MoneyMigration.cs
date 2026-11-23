using Microsoft.Data.Sqlite;
using System.Text.RegularExpressions;
namespace CakeShop.Infrastructure.Data;

// Rebuild only monetary affinities, preserving all columns, constraints, indexes and triggers.
// Existing REAL values cannot regain precision already lost; CAST retains their stored representation.
public static class MoneyMigration
{
    private static readonly IReadOnlyDictionary<string, string[]> Columns = new Dictionary<string, string[]>
    {
        ["products"] = ["price", "cost_price"],
        ["orders"] = ["subtotal", "discount_amount", "tax_amount", "total_amount"],
        ["order_items"] = ["unit_price", "cost_price", "discount", "subtotal"],
        ["payments"] = ["amount", "cash_given", "change_given"],
        ["expenses"] = ["amount"],
        ["stock_movements"] = ["cost_per_unit"]
    };
    private static void Execute(SqliteConnection db, string sql, SqliteTransaction? tx = null)
    {
        using var cmd = db.CreateCommand(); cmd.Transaction = tx; cmd.CommandText = sql; cmd.ExecuteNonQuery();
    }
    public static void Apply(SqliteConnection db)
    {
        Execute(db, "CREATE TABLE IF NOT EXISTS schema_migrations(version TEXT PRIMARY KEY, applied_at TEXT NOT NULL);");
        using (var check = db.CreateCommand())
        {
            check.CommandText = "SELECT COUNT(*) FROM schema_migrations WHERE version='api-money-text-v1';";
            if (Convert.ToInt32(check.ExecuteScalar()) > 0) return;
        }
        // Snapshot uses SQLite's backup API, so it also includes committed WAL data.
        if (db.DataSource != ":memory:")
        {
            var backupPath = db.DataSource + ".pre-money-" + Guid.NewGuid().ToString("N") + ".db";
            using var backup = new SqliteConnection(new SqliteConnectionStringBuilder { DataSource = backupPath }.ToString());
            backup.Open(); db.BackupDatabase(backup);
        }
        Execute(db, "PRAGMA foreign_keys=OFF;");
        try
        {
            using var tx = db.BeginTransaction(deferred: false);
            foreach (var (table, moneyColumns) in Columns) Rebuild(db, tx, table, moneyColumns);
            using (var verify = db.CreateCommand())
            {
                verify.Transaction = tx; verify.CommandText = "PRAGMA foreign_key_check;";
                using var reader = verify.ExecuteReader();
                if (reader.Read()) throw new InvalidOperationException("Database has foreign-key violations; migration rolled back. Repair from a verified backup.");
            }
            Execute(db, "INSERT INTO schema_migrations VALUES ('api-money-text-v1',strftime('%Y-%m-%dT%H:%M:%fZ','now'));", tx);
            tx.Commit();
        }
        finally { Execute(db, "PRAGMA foreign_keys=ON;"); }
    }
    private static void Rebuild(SqliteConnection db, SqliteTransaction tx, string table, string[] moneyColumns)
    {
        string original;
        using (var schema = db.CreateCommand())
        {
            schema.Transaction = tx; schema.CommandText = "SELECT sql FROM sqlite_master WHERE type='table' AND name=$table;";
            schema.Parameters.AddWithValue("$table", table);
            original = schema.ExecuteScalar()?.ToString() ?? throw new InvalidOperationException($"Missing table {table}");
        }
        var changed = original;
        foreach (var column in moneyColumns)
            changed = Regex.Replace(changed, $@"\b{column}\s+REAL\b", column + " TEXT", RegexOptions.IgnoreCase);
        if (table == "products")
            changed = Regex.Replace(changed, @",\s*UNIQUE\s*\(\s*(barcode|item_code)\s*\)", "", RegexOptions.IgnoreCase);
        if (changed == original) return;
        var columns = new List<string>();
        using (var info = db.CreateCommand())
        {
            info.Transaction = tx; info.CommandText = $"PRAGMA table_info({table});";
            using var reader = info.ExecuteReader();
            while (reader.Read()) columns.Add(reader.GetString(1));
        }
        var objects = new List<string>();
        using (var schema = db.CreateCommand())
        {
            schema.Transaction = tx;
            schema.CommandText = "SELECT sql FROM sqlite_master WHERE tbl_name=$table AND type IN ('index','trigger') AND sql IS NOT NULL;";
            schema.Parameters.AddWithValue("$table", table);
            using var reader = schema.ExecuteReader(); while (reader.Read()) objects.Add(reader.GetString(0));
        }
        var temp = "migration_" + table;
        var create = "CREATE TABLE " + temp + changed[changed.IndexOf('(')..];
        Execute(db, create, tx);
        static string Quote(string identifier) => "\"" + identifier.Replace("\"", "\"\"") + "\"";
        var names = string.Join(",", columns.Select(Quote));
        var values = string.Join(",", columns.Select(c => moneyColumns.Contains(c) ? $"CAST({Quote(c)} AS TEXT)" : Quote(c)));
        Execute(db, $"INSERT INTO {temp} ({names}) SELECT {values} FROM {table}; DROP TABLE {table}; ALTER TABLE {temp} RENAME TO {table};", tx);
        foreach (var sql in objects) Execute(db, sql, tx);
    }
}
