using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Data;

// Adds the tables the desktop schema has and the API did not (cash sessions, settings).
// Idempotent: every statement uses IF NOT EXISTS, so it is safe on every startup and never
// touches existing rows. Definitions match CakeShopPOS/electron/db/migrations.ts exactly so the
// API and the desktop app can share one database file.
public static class SchemaAlignment
{
    public static void Apply(SqliteConnection db)
    {
        using var tx = db.BeginTransaction();
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        cmd.CommandText = @"
            CREATE TABLE IF NOT EXISTS cash_sessions(
                id TEXT PRIMARY KEY,
                session_date TEXT NOT NULL,
                terminal_id TEXT NOT NULL DEFAULT 'T1',
                shop_id TEXT,
                cashier_id TEXT,
                cashier_name TEXT,
                opening_float TEXT NOT NULL DEFAULT '0',
                notes TEXT,
                created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
                sync_status TEXT DEFAULT 'pending',
                UNIQUE(shop_id,session_date,terminal_id));
            CREATE TABLE IF NOT EXISTS settings(
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL,
                updated_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')));";
        cmd.ExecuteNonQuery();
        tx.Commit();
    }

    // Records that cloud backup/sync will need to merge later get an updated_at timestamp that the database
    // itself maintains (insert and update triggers), so no application code has to remember to set it and
    // the local POS never depends on any cloud service. Ids are already UUID text and created_at already
    // exists. products, inventory and shops already carry updated_at. Idempotent and run last at startup,
    // because earlier migrations may rebuild a table (which drops its triggers).
    private static readonly string[] SyncTables =
        ["users", "categories", "suppliers", "orders", "expenses", "cash_sessions", "stock_movements"];

    public static void AddSyncTimestamps(SqliteConnection db)
    {
        using var tx = db.BeginTransaction();
        using var cmd = db.CreateCommand();
        cmd.Transaction = tx;
        foreach (var table in SyncTables)
        {
            cmd.CommandText = $"SELECT COUNT(*) FROM pragma_table_info('{table}') WHERE name='updated_at'";
            if (Convert.ToInt32(cmd.ExecuteScalar()) == 0)
            {
                cmd.CommandText = $"ALTER TABLE {table} ADD COLUMN updated_at TEXT";
                cmd.ExecuteNonQuery();
                // existing rows: their last change is unknown, so the creation time is the best answer
                cmd.CommandText = $"UPDATE {table} SET updated_at = COALESCE(created_at, strftime('%Y-%m-%dT%H:%M:%fZ','now')) WHERE updated_at IS NULL";
                cmd.ExecuteNonQuery();
            }
            cmd.CommandText = $@"
                CREATE TRIGGER IF NOT EXISTS trg_{table}_updated_ins AFTER INSERT ON {table}
                WHEN NEW.updated_at IS NULL
                BEGIN UPDATE {table} SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE rowid = NEW.rowid; END;
                CREATE TRIGGER IF NOT EXISTS trg_{table}_updated_upd AFTER UPDATE ON {table}
                WHEN NEW.updated_at IS OLD.updated_at
                BEGIN UPDATE {table} SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE rowid = NEW.rowid; END;";
            cmd.ExecuteNonQuery();
        }
        tx.Commit();
    }
}
