using CakeShop.Application.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;

namespace CakeShop.Tests;

// Boots the real API against a throw-away SQLite file and seeds three shops, so every test
// exercises routing, authentication, role rules, shop scoping and the database together.
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string ShopA = "b0000000-0000-0000-0000-000000000001";
    public const string ShopB = "b0000000-0000-0000-0000-0000000000b2";
    public const string ShopC = "b0000000-0000-0000-0000-0000000000c3";
    public const string Password = "Passw0rd!";

    private readonly string _directory = Path.Combine(Path.GetTempPath(), "cakeshop-tests-" + Guid.NewGuid().ToString("N"));
    public string DatabasePath => Path.Combine(_directory, "test.db");
    public string Today { get; }

    public ApiFactory()
    {
        Directory.CreateDirectory(_directory);
        // A stand-in for the built screens, served by the API itself (Frontend:Path).
        Directory.CreateDirectory(Path.Combine(_directory, "web", "assets"));
        File.WriteAllText(Path.Combine(_directory, "web", "index.html"), "<!doctype html><title>Nexzt POS</title><div id=root></div>");
        File.WriteAllText(Path.Combine(_directory, "web", "assets", "app.js"), "console.log('app');");
        Today = new BusinessTime("Asia/Colombo").Local(DateTime.UtcNow).ToString("yyyy-MM-dd");
        _ = Services; // starts the host, which creates and migrates the database
        Seed();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Database:SqlitePath", DatabasePath);
        builder.UseSetting("Backup:LocalBackupFolder", Path.Combine(_directory, "backups"));
        builder.UseSetting("Backup:IntervalHours", "168");
        builder.UseSetting("Frontend:Path", Path.Combine(_directory, "web"));
    }

    private readonly System.Collections.Concurrent.ConcurrentDictionary<string, string> _sessions = new();

    // Logs in once per user through the real endpoint (the API throttles repeated logins) and
    // reuses that session cookie for every client handed out afterwards.
    public async Task<HttpClient> ClientAsync(string? username)
    {
        var client = CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });
        if (username == null) return client;
        if (!_sessions.TryGetValue(username, out var cookie))
        {
            var response = await client.PostAsJsonAsync("/api/auth/login", new { username, password = Password });
            response.EnsureSuccessStatusCode();
            cookie = response.Headers.GetValues("Set-Cookie").First().Split(';')[0];
            _sessions[username] = cookie;
        }
        client.DefaultRequestHeaders.Add("Cookie", cookie);
        return client;
    }

    private void Seed()
    {
        using var db = new SqliteConnection($"Data Source={DatabasePath};Foreign Keys=True");
        db.Open();
        void Run(string sql, params (string, object?)[] args)
        {
            using var cmd = db.CreateCommand();
            cmd.CommandText = sql;
            foreach (var (name, value) in args) cmd.Parameters.AddWithValue(name, value ?? DBNull.Value);
            cmd.ExecuteNonQuery();
        }

        Run("INSERT INTO shops(id,name,branch_code) VALUES ($id,'Other Shop','B2')", ("$id", ShopB));

        var hash = CredentialHash.Hash(Password);
        void User(string id, string shop, string email, string role) => Run(
            @"INSERT INTO users(id,user_code,shop_id,name,email,pin_hash,password_hash,role,is_active,credential_reset_required)
              VALUES ($id,$code,$shop,$email,$email,$pin,$hash,$role,1,0)",
            ("$id", id), ("$code", "USR-T-" + id), ("$shop", shop), ("$email", email), ("$pin", CredentialHash.Hash("pin-" + id)), ("$hash", hash), ("$role", role));
        User("t-owner", ShopA, "owner-a", "owner");
        User("t-manager", ShopA, "manager-a", "manager");
        User("t-cashier", ShopA, "cashier-a", "cashier");
        User("t-owner-b", ShopB, "owner-b", "owner");

        void Product(string id, string shop, string name, int tracked, int active, double? stock, double min = 5) {
            Run(@"INSERT INTO products(id,product_code,item_code,name,price,cost_price,barcode,shop_id,track_inventory,is_active)
                  VALUES ($id,$code,$code,$name,'100.00','30.00',$id,$shop,$tracked,$active)",
                ("$id", id), ("$code", "PRD-T-" + id), ("$name", name), ("$shop", shop), ("$tracked", tracked), ("$active", active));
            if (stock != null)
                Run("INSERT INTO inventory(id,product_id,quantity,min_quantity,shop_id) VALUES ($i,$id,$q,$m,$shop)",
                    ("$i", "inv-" + id), ("$id", id), ("$q", stock), ("$m", min), ("$shop", shop));
        }
        Product("p-low", ShopA, "Low Cake", 1, 1, 2);
        Product("p-equal", ShopA, "Equal Cake", 1, 1, 5);
        Product("p-ok", ShopA, "Healthy Cake", 1, 1, 50);
        Product("p-untracked", ShopA, "Untracked", 0, 1, 0);
        Product("p-inactive", ShopA, "Inactive", 1, 0, 0);
        Product("p-noinv", ShopA, "No Inventory Row", 1, 1, null);
        Product("p-other", ShopB, "Other Shop Low", 1, 1, 0);

        Run("INSERT INTO suppliers(id,shop_id,name) VALUES ('s-flour',$shop,'Flour Co')", ("$shop", ShopA));
        Run("INSERT INTO suppliers(id,shop_id,name) VALUES ('s-other',$shop,'Other Co')", ("$shop", ShopB));
        void Movement(string id, string product, string type, double qty, string? supplierId, string? supplierName, string? total, string? cost,
                      string? invoice, string created, string shop, string? note = null) =>
            Run(@"INSERT INTO stock_movements(id,product_id,type,quantity,quantity_before,quantity_after,supplier_id,supplier_name,total_cost,cost_per_unit,invoice_no,done_by,created_at,shop_id,note)
                  VALUES ($id,$p,$type,$q,0,$q,$sid,$sname,$total,$cost,$inv,'t-owner',$created,$shop,$note)",
                ("$id", id), ("$p", product), ("$type", type), ("$q", qty), ("$sid", supplierId), ("$sname", supplierName),
                ("$total", total), ("$cost", cost), ("$inv", invoice), ("$created", created), ("$shop", shop), ("$note", note));
        Movement("m-flour", "p-ok", "IN", 10, "s-flour", "Flour Co", "125.00", "12.50", "INV-1", "2026-11-10T08:00:00.000Z", ShopA, "weekly flour");
        Movement("m-direct", "p-low", "IN", 4, null, null, null, null, null, "2026-11-20T08:00:00.000Z", ShopA);
        Movement("m-sale", "p-ok", "SALE", 1, null, null, null, null, null, "2026-11-21T08:00:00.000Z", ShopA);
        Movement("m-out", "p-ok", "OUT", 1, null, null, null, null, null, "2026-11-22T08:00:00.000Z", ShopA);
        Movement("m-other", "p-other", "IN", 9, null, null, "9.00", "1.00", null, "2026-11-20T09:00:00.000Z", ShopB);

        void Expense(string id, string shop, string? category, string description, string amount, string date) =>
            Run(@"INSERT INTO expenses(id,shop_id,category,description,amount,expense_date,added_by,local_id,supplier_name,invoice_no,payment_method)
                  VALUES ($id,$shop,$cat,$desc,$amount,$date,'t-owner',$local,'Flour Co','INV-9','CARD')",
                ("$id", id), ("$shop", shop), ("$cat", category), ("$desc", description), ("$amount", amount), ("$date", date), ("$local", "local-" + id));
        Expense("e-power", ShopA, "Utilities", "Electricity", "100.10", Today);
        Expense("e-water", ShopA, "Utilities", "Water", "50.20", Today);
        Expense("e-rent", ShopA, "Rent", "Shop rent", "1000.00", "2020-01-05");
        Expense("e-misc", ShopA, null, "Misc", "25.00", "2020-01-06");
        Expense("e-other", ShopB, "Rent", "Other shop rent", "999.00", Today);

        SeedReportShop(Run);

        // Move everything out of the WAL file so a plain file copy is a complete database.
        Run("PRAGMA wal_checkpoint(TRUNCATE)");
        var dump = Environment.GetEnvironmentVariable("CAKESHOP_DUMP_DB");
        if (!string.IsNullOrWhiteSpace(dump))
        {
            db.Close();
            SqliteConnection.ClearAllPools();
            File.Copy(DatabasePath, dump, overwrite: true);
        }
    }

    // A third shop holds the report data so the other tests' shops stay untouched. Dates are fixed and in
    // the past so results are deterministic. Times are UTC; Colombo is UTC+5:30, so 19:00Z on the 10th is
    // 00:30 on the 11th and must land on the 11th.
    private static void SeedReportShop(Action<string, (string, object?)[]> run)
    {
        void Exec(string sql, params (string, object?)[] args) => run(sql, args);
        Exec("INSERT INTO shops(id,name,branch_code,address,phone) VALUES ($c,'Report Shop','B3','1 Test Road','0112223333')", ("$c", ShopC));
        Exec(@"INSERT INTO users(id,user_code,shop_id,name,email,pin_hash,password_hash,role,is_active,credential_reset_required)
               VALUES ('t-owner-c','USR-T-c',$c,'owner-c','owner-c',$pin,$hash,'owner',1,0)",
            ("$c", ShopC), ("$pin", CredentialHash.Hash("pin-c")), ("$hash", CredentialHash.Hash(Password)));
        Exec("INSERT INTO categories(id,name,code_prefix,color,shop_id) VALUES ('c-cakes','Cakes','CKS','#ec4899',$c)", ("$c", ShopC));

        void Product(string id, string name, string? category, double? stock, double min = 5)
        {
            Exec(@"INSERT INTO products(id,product_code,category_id,item_code,name,price,cost_price,barcode,shop_id,track_inventory,is_active)
                   VALUES ($id,$code,$cat,$code,$name,'100.00','30.00',$id,$c,1,1)",
                ("$id", id), ("$code", "PRD-C-" + id), ("$cat", category), ("$name", name), ("$c", ShopC));
            if (stock != null)
                Exec("INSERT INTO inventory(id,product_id,quantity,min_quantity,shop_id) VALUES ($i,$id,$q,$m,$c)",
                    ("$i", "inv-" + id), ("$id", id), ("$q", stock), ("$m", min), ("$c", ShopC));
        }
        Product("c-ok", "Healthy Cake", "c-cakes", 50);
        Product("c-low", "Low Cake", "c-cakes", 2);
        Product("c-equal", "Equal Cake", null, 5);
        Product("c-noinv", "No Inventory Row", null, null);
        Product("c-zero", "Sold Out", null, 0);

        void Order(string id, string no, string terminal, string subtotal, string discount, string tax, string total, string status,
                   string cashierName, string created, string method, string? given)
        {
            Exec(@"INSERT INTO orders(id,order_no,terminal_id,subtotal,discount_amount,tax_amount,total_amount,status,cashier_id,cashier_name,created_at,local_id,shop_id)
                   VALUES ($id,$no,$terminal,$sub,$disc,$tax,$total,$status,'t-owner-c',$cname,$created,$local,$c)",
                ("$id", id), ("$no", no), ("$terminal", terminal), ("$sub", subtotal), ("$disc", discount), ("$tax", tax), ("$total", total),
                ("$status", status), ("$cname", cashierName), ("$created", created), ("$local", "local-" + id), ("$c", ShopC));
            Exec("INSERT INTO payments(id,order_id,method,amount,cash_given,change_given) VALUES ($pid,$id,$m,$total,$given,'0.00')",
                ("$pid", "pay-" + id), ("$id", id), ("$m", method), ("$total", total), ("$given", given));
        }
        void Line(string id, string order, string product, string name, string code, string unit, string? cost, double qty, string discount, string subtotal) =>
            Exec(@"INSERT INTO order_items(id,order_id,product_id,product_name,item_code,unit_price,cost_price,quantity,discount,subtotal)
                   VALUES ($id,$o,$p,$n,$c,$u,$cost,$q,$d,$s)",
                ("$id", id), ("$o", order), ("$p", product), ("$n", name), ("$c", code), ("$u", unit), ("$cost", cost), ("$q", qty), ("$d", discount), ("$s", subtotal));

        Order("o1", "ORD-20261111-0001", "T1", "250.00", "0.00", "0.00", "250.00", "completed", "Cashier A", "2026-11-10T19:00:00.000Z", "CASH", "300.00");
        Line("l1", "o1", "c-ok", "Healthy Cake", "PRD-C-c-ok", "100.00", "30.00", 2, "0.00", "200.00");
        Line("l2", "o1", "c-low", "Low Cake", "PRD-C-c-low", "50.00", null, 1, "0.00", "50.00");
        Order("o2", "ORD-20261111-0002", "T2", "300.00", "30.00", "15.50", "285.50", "completed", "Manager A", "2026-11-11T05:15:00.000Z", "CARD", null);
        Line("l3", "o2", "c-ok", "Healthy Cake", "PRD-C-c-ok", "100.00", "30.00", 3, "30.00", "270.00");
        Order("o3", "ORD-20261112-0001", "T1", "125.55", "0.00", "0.00", "125.55", "completed", "Cashier A", "2026-11-12T09:45:00.000Z", "TRANSFER", null);
        Line("l4", "o3", "c-equal", "Equal Cake", "PRD-C-c-equal", "41.85", "10.00", 3, "0.00", "125.55");
        Order("o4", "ORD-20261112-0002", "T1", "999.00", "0.00", "0.00", "999.00", "cancelled", "Cashier A", "2026-11-12T10:00:00.000Z", "CASH", "999.00");
        Line("l5", "o4", "c-ok", "Healthy Cake", "PRD-C-c-ok", "100.00", "30.00", 9, "0.00", "900.00");
        Order("o5", "ORD-20261120-0001", "T1", "80.00", "0.00", "0.00", "80.00", "completed", "Cashier A", "2026-11-20T04:00:00.000Z", "CASH", "100.00");
        Line("l6", "o5", "c-noinv", "No Inventory Row", "PRD-C-c-noinv", "80.00", "25.00", 1, "0.00", "80.00");

        Exec(@"INSERT INTO stock_movements(id,product_id,type,quantity,quantity_before,quantity_after,cost_per_unit,done_by,created_at,shop_id,note)
               VALUES ('m-damage','c-ok','DAMAGE',2,10,8,'30.00','t-owner-c','2026-11-11T08:00:00.000Z',$c,'dropped')", ("$c", ShopC));
        Exec("INSERT INTO expenses(id,shop_id,category,description,amount,expense_date,added_by,local_id,payment_method) VALUES ('e-nov1',$c,'Utilities','Nov power','40.10','2026-11-11','t-owner-c','local-e-nov1','CASH')", ("$c", ShopC));
        Exec("INSERT INTO expenses(id,shop_id,category,description,amount,expense_date,added_by,local_id,payment_method) VALUES ('e-nov2',$c,NULL,'Nov misc','12.00','2026-11-20','t-owner-c','local-e-nov2','CARD')", ("$c", ShopC));
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (!disposing) return;
        SqliteConnection.ClearAllPools();
        try { Directory.Delete(_directory, true); } catch { /* temp files; the OS cleans them later */ }
    }
}
