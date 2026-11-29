using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Data.Sqlite;

namespace CakeShop.Tests;

// A brand-new install: the API creates an empty database with no accounts.
public sealed class NewInstallFactory : WebApplicationFactory<Program>
{
    private readonly string _directory = Path.Combine(Path.GetTempPath(), "cakeshop-setup-" + Guid.NewGuid().ToString("N"));
    public string DatabasePath => Path.Combine(_directory, "new.db");

    public NewInstallFactory()
    {
        Directory.CreateDirectory(_directory);
        _ = Services; // starts the host, which creates the database
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.UseSetting("Database:SqlitePath", DatabasePath);
        builder.UseSetting("Backup:LocalBackupFolder", Path.Combine(_directory, "backups"));
        builder.UseSetting("Backup:IntervalHours", "168");
    }

    protected override void Dispose(bool disposing)
    {
        base.Dispose(disposing);
        if (!disposing) return;
        SqliteConnection.ClearAllPools();
        try { Directory.Delete(_directory, true); } catch { /* temp files */ }
    }
}

public sealed class SetupTests
{
    private static HttpClient Client(NewInstallFactory f) => f.CreateClient(new WebApplicationFactoryClientOptions { HandleCookies = false });

    private static object Setup(string password = "Owner#2026", string? confirm = null, string shop = "Sweet Corner") => new
    {
        shopName = shop, address = "12 Main Street", phone = "0771234567",
        username = "owner", password, confirmPassword = confirm ?? password
    };

    private static async Task<bool> NeedsSetup(HttpClient client) =>
        JsonDocument.Parse(await client.GetStringAsync("/api/setup/status")).RootElement.GetProperty("needsSetup").GetBoolean();

    [Fact]
    public async Task A_new_install_has_no_accounts_and_asks_for_setup()
    {
        using var f = new NewInstallFactory();
        var client = Client(f);
        Assert.True(await NeedsSetup(client));
        var login = await client.PostAsJsonAsync("/api/auth/login", new { username = "owner@wasanabakes.lk", password = "anything" });
        Assert.Equal(HttpStatusCode.Unauthorized, login.StatusCode);

        // No demo data: one neutral shop for setup to fill in, and nothing else.
        using var db = new SqliteConnection($"Data Source={f.DatabasePath}");
        db.Open();
        long Count(string sql) { using var cmd = db.CreateCommand(); cmd.CommandText = sql; return (long)cmd.ExecuteScalar()!; }
        Assert.Equal(0L, Count("SELECT COUNT(*) FROM users"));
        Assert.Equal(0L, Count("SELECT COUNT(*) FROM categories"));
        Assert.Equal(0L, Count("SELECT COUNT(*) FROM products"));
        Assert.Equal(0L, Count("SELECT COUNT(*) FROM inventory"));
        Assert.Equal(1L, Count("SELECT COUNT(*) FROM shops WHERE name='My Shop'"));
    }

    [Fact]
    public async Task Setup_creates_the_owner_and_shop_then_closes_for_good()
    {
        using var f = new NewInstallFactory();
        var client = Client(f);

        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/setup", Setup(confirm: "different"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/setup", Setup(password: "short"))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await client.PostAsJsonAsync("/api/setup", Setup(shop: " "))).StatusCode);
        Assert.True(await NeedsSetup(client)); // failed attempts changed nothing

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/setup", Setup())).StatusCode);
        Assert.False(await NeedsSetup(client));

        // The owner can sign in and the shop has the details from setup.
        var login = await client.PostAsJsonAsync("/api/auth/login", new { username = "owner", password = "Owner#2026" });
        Assert.Equal(HttpStatusCode.OK, login.StatusCode);
        var cookie = login.Headers.GetValues("Set-Cookie").First().Split(';')[0];
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/shops/current");
        request.Headers.Add("Cookie", cookie);
        var shop = JsonDocument.Parse(await (await client.SendAsync(request)).Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("Sweet Corner", shop.GetProperty("name").GetString());
        Assert.Equal("0771234567", shop.GetProperty("phone").GetString());

        // Nobody can run setup again to take over the shop.
        var again = await client.PostAsJsonAsync("/api/setup", Setup(shop: "Taken Over"));
        Assert.Equal(HttpStatusCode.Conflict, again.StatusCode);
    }

    [Fact]
    public async Task Setup_retires_the_passwordless_accounts_older_versions_created()
    {
        using var f = new NewInstallFactory();
        using (var db = new SqliteConnection($"Data Source={f.DatabasePath}"))
        {
            db.Open();
            using var cmd = db.CreateCommand();
            cmd.CommandText = @"INSERT INTO users(id,shop_id,name,email,pin_hash,password_hash,role,is_active,credential_reset_required)
                VALUES ('u0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001','Old Owner','owner@wasanabakes.lk',$h,$h,'owner',1,1)";
            cmd.Parameters.AddWithValue("$h", CredentialHash.Hash(""));
            cmd.ExecuteNonQuery();
        }
        var client = Client(f);
        Assert.True(await NeedsSetup(client)); // an owner who cannot sign in does not count

        Assert.Equal(HttpStatusCode.NoContent, (await client.PostAsJsonAsync("/api/setup", Setup())).StatusCode);
        using var check = new SqliteConnection($"Data Source={f.DatabasePath}");
        check.Open();
        using var q = check.CreateCommand();
        q.CommandText = "SELECT is_active FROM users WHERE id='u0000000-0000-0000-0000-000000000001'";
        Assert.Equal(0L, q.ExecuteScalar());
    }
}
