using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Data;

// Runs the local_schema_sqlite.sql script against the local database on startup.
// Safe to run every time the app starts — every statement uses "IF NOT EXISTS".
public class DatabaseInitializer
{
    private readonly ISqliteConnectionFactory _factory;
    private readonly string _schemaFilePath;

    public DatabaseInitializer(ISqliteConnectionFactory factory, string schemaFilePath)
    {
        _factory = factory;
        _schemaFilePath = schemaFilePath;
    }

    public void Initialize()
    {
        var schemaSql = File.ReadAllText(_schemaFilePath);

        using var connection = _factory.CreateConnection();
        using var command = connection.CreateCommand();
        command.CommandText = schemaSql;
        command.ExecuteNonQuery();

        EnsureColumnsExist(connection);
        ExpandUserRoles(connection);
        InventoryOperationMigration.Apply(connection);
        SchemaAlignment.Apply(connection);
        using (var migration = connection.CreateCommand())
        {
            migration.CommandText = "CREATE TABLE IF NOT EXISTS order_counters(prefix TEXT PRIMARY KEY, last_seq INTEGER NOT NULL); CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_number ON orders(order_no); CREATE UNIQUE INDEX IF NOT EXISTS ux_orders_local_id ON orders(local_id) WHERE local_id IS NOT NULL AND local_id != '';";
            migration.ExecuteNonQuery();
        }
        SeedDefaultShopIfEmpty(connection);

        // No accounts are created here: first-run setup creates the owner (SetupService).
        // Default categories are no longer seeded: categories exist only when the owner creates them.
        CakeShop.Infrastructure.Services.AuthSecurity.Migrate(connection);
        MoneyMigration.Apply(connection);
        ReferenceCodes.Migrate(connection);
        SchemaAlignment.AddSyncTimestamps(connection);
        using var info = connection.CreateCommand();
        info.CommandText = "SELECT COUNT(*) FROM pragma_table_info('stock_movements') WHERE name='done_by';";
        if (Convert.ToInt32(info.ExecuteScalar()) == 0)
        {
            info.CommandText = "ALTER TABLE stock_movements ADD COLUMN done_by TEXT;";
            info.ExecuteNonQuery();
        }
    }

    private static void ExpandUserRoles(SqliteConnection connection)
    {
        using var query=connection.CreateCommand();
        query.CommandText="SELECT sql FROM sqlite_master WHERE type='table' AND name='users'";
        var original=query.ExecuteScalar()?.ToString() ?? throw new InvalidOperationException("Users table missing");
        if(original.Contains("'staff'"))return;
        var changed=original.Replace("'owner', 'admin', 'manager', 'cashier'","'owner', 'admin', 'manager', 'cashier', 'staff'");
        if(changed==original)throw new InvalidOperationException("Unknown users role schema");
        changed=System.Text.RegularExpressions.Regex.Replace(changed,@"^CREATE TABLE (IF NOT EXISTS )?users", "CREATE TABLE users_role_migration",System.Text.RegularExpressions.RegexOptions.IgnoreCase);
        using var command=connection.CreateCommand();
        command.CommandText="PRAGMA foreign_keys=OFF";command.ExecuteNonQuery();
        try {
            command.CommandText="BEGIN IMMEDIATE";command.ExecuteNonQuery();
            command.CommandText=changed;command.ExecuteNonQuery();
            command.CommandText="INSERT INTO users_role_migration SELECT * FROM users; DROP TABLE users; ALTER TABLE users_role_migration RENAME TO users; CREATE INDEX idx_users_shop ON users(shop_id); CREATE INDEX idx_users_role ON users(role);";
            command.ExecuteNonQuery();
            command.CommandText="PRAGMA foreign_key_check";
            using(var check=command.ExecuteReader())if(check.Read())throw new InvalidOperationException("User role migration found broken references");
            command.CommandText="COMMIT";command.ExecuteNonQuery();
        } catch { command.CommandText="ROLLBACK";command.ExecuteNonQuery();throw; }
        finally { command.CommandText="PRAGMA foreign_keys=ON";command.ExecuteNonQuery(); }
    }

    private static void EnsureColumnsExist(SqliteConnection connection)
    {
        foreach (var table in new[] { "products", "orders", "expenses", "inventory", "stock_movements", "categories" })
        {
            var columns = new HashSet<string>();
            using (var info = connection.CreateCommand())
            {
                info.CommandText = $"PRAGMA table_info({table});";
                using var reader = info.ExecuteReader();
                while (reader.Read()) columns.Add(reader.GetString(1));
            }
            if (!columns.Contains("shop_id"))
            {
                using var alter = connection.CreateCommand();
                alter.CommandText = $"ALTER TABLE {table} ADD COLUMN shop_id TEXT;";
                alter.ExecuteNonQuery();
            }
        }
    }

    private static void SeedDefaultShopIfEmpty(SqliteConnection connection)
    {
        using var checkCmd = connection.CreateCommand();
        checkCmd.CommandText = "SELECT COUNT(*) FROM shops;";
        var count = Convert.ToInt32(checkCmd.ExecuteScalar());
        if (count > 0) return;

        using var insertCmd = connection.CreateCommand();
        insertCmd.CommandText = @"
            INSERT INTO shops (id, name, branch_code, address, phone, currency)
            VALUES ('b0000000-0000-0000-0000-000000000001', 'My Shop', 'B1', NULL, NULL, 'LKR');";
        // The owner enters the real name, address and phone in first-run setup (SetupService).
        insertCmd.ExecuteNonQuery();
    }
}