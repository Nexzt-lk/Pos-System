using Microsoft.Data.Sqlite;
namespace CakeShop.Infrastructure.Data;
public static class InventoryOperationMigration
{
    public static void Apply(SqliteConnection db)
    {
        using var tx=db.BeginTransaction();
        using var cmd=db.CreateCommand();cmd.Transaction=tx;
        cmd.CommandText=@"CREATE TABLE IF NOT EXISTS inventory_operations(shop_id TEXT NOT NULL,operation_id TEXT NOT NULL,request_hash TEXT NOT NULL,result_json TEXT NOT NULL,PRIMARY KEY(shop_id,operation_id));
            CREATE TABLE IF NOT EXISTS suppliers(id TEXT PRIMARY KEY,shop_id TEXT,name TEXT NOT NULL,phone TEXT,contact_person TEXT,email TEXT,address TEXT,notes TEXT,is_active INTEGER NOT NULL DEFAULT 1,created_at TEXT DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),sync_status TEXT DEFAULT 'pending');";
        cmd.ExecuteNonQuery();
        void Add(string table,string column,string type)
        {
            cmd.CommandText=$"SELECT COUNT(*) FROM pragma_table_info('{table}') WHERE name='{column}'";
            if(Convert.ToInt32(cmd.ExecuteScalar())!=0)return;
            cmd.CommandText=$"ALTER TABLE {table} ADD COLUMN {column} {type}";cmd.ExecuteNonQuery();
        }
        foreach(var table in new[]{"expenses","stock_movements"})
            foreach(var column in new[]{"supplier_id","supplier_name","invoice_no","payment_method"}) Add(table,column,"TEXT");
        Add("suppliers","shop_id","TEXT");
        Add("stock_movements","total_cost","TEXT");
        Add("stock_movements","done_by","TEXT");
        // Sales and stock changes mark inventory rows for cloud backup. The schema file never had this
        // column (only the old desktop schema did), so on a new database every tracked-product sale failed.
        Add("inventory","sync_status","TEXT DEFAULT 'pending'");
        // The owner's per-product discount, in percent; cashiers may give at most this.
        Add("products","discount_percent","TEXT NOT NULL DEFAULT '0'");
        tx.Commit();
    }
}
