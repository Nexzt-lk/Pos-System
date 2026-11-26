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

        SeedDefaultUsersIfEmpty(connection);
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
            VALUES ('b0000000-0000-0000-0000-000000000001', 'Rasa Cake House - Kandy Branch', 'B1', 'No. 45, Peradeniya Road, Kandy', '+94 81 223 4567', 'LKR');";
        insertCmd.ExecuteNonQuery();
    }

    private static void SeedDefaultUsersIfEmpty(SqliteConnection connection)
    {
        using var checkCmd = connection.CreateCommand();
        checkCmd.CommandText = "SELECT COUNT(*) FROM users;";
        var count = Convert.ToInt32(checkCmd.ExecuteScalar());
        if (count > 0) return;

        var defaultUsers = new (string Id, string Name, string Email, string Role, string Pin, string Password)[]
        {
            ("u0000000-0000-0000-0000-000000000001", "Janaka Ariyarathna (Owner)", "owner@wasanabakes.lk", "owner", "", ""),
            ("u0000000-0000-0000-0000-000000000002", "Sunil Jayasinghe (Manager)", "manager@wasanabakes.lk", "manager", "", ""),
            ("u0000000-0000-0000-0000-000000000003", "Cashier 01", "cashier1@wasanabakes.lk", "cashier", "", ""),
            ("u0000000-0000-0000-0000-000000000004", "Cashier 02", "cashier2@wasanabakes.lk", "cashier", "", "")
        };

        foreach (var u in defaultUsers)
        {
            using var insertCmd = connection.CreateCommand();
            insertCmd.CommandText = @"
                INSERT INTO users (id, shop_id, name, email, pin_hash, password_hash, role, is_active)
                VALUES ($id, 'b0000000-0000-0000-0000-000000000001', $name, $email, $pin, $pass, $role, 1);";
            insertCmd.Parameters.AddWithValue("$id", u.Id);
            insertCmd.Parameters.AddWithValue("$name", u.Name);
            insertCmd.Parameters.AddWithValue("$email", u.Email);
            insertCmd.Parameters.AddWithValue("$pin", u.Pin);
            insertCmd.Parameters.AddWithValue("$pass", u.Password);
            insertCmd.Parameters.AddWithValue("$role", u.Role);
            insertCmd.ExecuteNonQuery();
        }
    }

    private static void SeedDefaultCategoriesIfEmpty(SqliteConnection connection)
    {
        var categories = new (string Name, string Prefix, string Color, string Icon, int SortOrder)[]
        {
            ("Cakes & Gateaux", "CAK", "#ec4899", "cake", 1),
            ("Sweet Items & Desserts", "SWT", "#a855f7", "cookie", 2),
            ("Biscuits & Cookies", "BIS", "#f59e0b", "cookie", 3),
            ("Birthday Deco & Party Items", "BDY", "#3b82f6", "party-popper", 4),
            ("Ice Cream & Frozen Treats", "ICE", "#06b6d4", "ice-cream", 5),
            ("Pastries & Savories", "PAS", "#e11d48", "croissant", 6),
            ("Breads & Buns", "BRD", "#d97706", "package", 7),
            ("Beverages & Coffee", "BEV", "#10b981", "coffee", 8)
        };

        foreach (var (name, prefix, color, icon, sort) in categories)
        {
            using var checkCmd = connection.CreateCommand();
            checkCmd.CommandText = "SELECT COUNT(*) FROM categories WHERE code_prefix = $prefix OR name = $name;";
            checkCmd.Parameters.AddWithValue("$prefix", prefix);
            checkCmd.Parameters.AddWithValue("$name", name);
            var exists = Convert.ToInt32(checkCmd.ExecuteScalar()) > 0;

            if (!exists)
            {
                using var insertCmd = connection.CreateCommand();
                insertCmd.CommandText = @"
                    INSERT INTO categories (id, name, code_prefix, color, icon, sort_order)
                    VALUES ($id, $name, $prefix, $color, $icon, $sort);";
                insertCmd.Parameters.AddWithValue("$id", Guid.NewGuid().ToString());
                insertCmd.Parameters.AddWithValue("$name", name);
                insertCmd.Parameters.AddWithValue("$prefix", prefix);
                insertCmd.Parameters.AddWithValue("$color", color);
                insertCmd.Parameters.AddWithValue("$icon", icon);
                insertCmd.Parameters.AddWithValue("$sort", sort);
                insertCmd.ExecuteNonQuery();
            }
        }
    }
}