using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Data.Sqlite;

namespace CakeShop.Tests;

// The owner sets a discount on each product; cashiers may give at most that, and never an order-wide
// discount. Owners and managers may give any discount. The server also calculates the tax (default 0%).
public sealed class SaleRulesTests : IClassFixture<ApiFactory>
{
    private readonly ApiFactory api;

    public SaleRulesTests(ApiFactory api)
    {
        this.api = api;
        // "p-ok" (100.00, plenty of stock) carries a 10% owner discount; "p-untracked" (100.00) has none.
        using var db = new SqliteConnection($"Data Source={api.DatabasePath}");
        db.Open();
        using var cmd = db.CreateCommand();
        cmd.CommandText = "UPDATE products SET discount_percent='10' WHERE id='p-ok'";
        cmd.ExecuteNonQuery();
    }

    private static object Sale(string product, decimal quantity, decimal lineDiscount, decimal orderDiscount = 0, decimal tax = 0, string? role = null) => new
    {
        idempotencyKey = Guid.NewGuid().ToString(),
        terminalId = "T1",
        items = new[] { new { productId = product, quantity, discount = lineDiscount } },
        discountType = "fixed",
        discountAmount = orderDiscount,
        taxAmount = tax,
        paymentMethod = "CASH",
        cashGiven = 500m,
        cashierRole = role // must be ignored: the role comes from the session
    };

    private async Task<HttpResponseMessage> Post(string user, object body) =>
        await (await api.ClientAsync(user)).PostAsJsonAsync("/api/orders/sale", body);

    [Fact]
    public async Task Cashier_can_give_the_product_discount_the_owner_set()
    {
        Assert.Equal(HttpStatusCode.OK, (await Post("cashier-a", Sale("p-ok", 2, 20m))).StatusCode); // 10% of 200
        Assert.Equal(HttpStatusCode.OK, (await Post("cashier-a", Sale("p-ok", 2, 5m))).StatusCode);  // less is fine
    }

    [Fact]
    public async Task Cashier_cannot_give_more_than_the_product_discount_even_by_claiming_the_owner_role()
    {
        var response = await Post("cashier-a", Sale("p-ok", 2, 20.01m, role: "owner"));
        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Contains("at most a 10% discount", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Cashier_cannot_discount_a_product_without_an_owner_discount_or_the_whole_order()
    {
        var line = await Post("cashier-a", Sale("p-untracked", 1, 1m));
        Assert.Equal(HttpStatusCode.Forbidden, line.StatusCode);
        Assert.Contains("has no discount", await line.Content.ReadAsStringAsync());

        var order = await Post("cashier-a", Sale("p-untracked", 1, 0, orderDiscount: 1m));
        Assert.Equal(HttpStatusCode.Forbidden, order.StatusCode);
        Assert.Contains("whole order", await order.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Weighed_items_sold_by_price_keep_their_small_rounding_discount()
    {
        // 0.333 kg of a 100.00/kg item is 33.30; selling "33.25 worth" leaves 0.05, under the 0.10 allowance.
        Assert.Equal(HttpStatusCode.OK, (await Post("cashier-a", Sale("p-untracked", 0.333m, 0.05m))).StatusCode);
    }

    [Fact]
    public async Task Owner_and_manager_are_not_limited()
    {
        Assert.Equal(HttpStatusCode.OK, (await Post("owner-a", Sale("p-untracked", 1, 50m, orderDiscount: 10m))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Post("manager-a", Sale("p-ok", 1, 60m))).StatusCode);
    }

    [Fact]
    public async Task Tax_from_the_client_must_match_the_server_rate()
    {
        var response = await Post("owner-a", Sale("p-untracked", 1, 0, tax: 5m));
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("Tax must be 0.00", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Owner_sets_the_product_discount_and_it_is_returned_with_the_product()
    {
        using var owner = await api.ClientAsync("owner-a");
        var update = await owner.PutAsJsonAsync("/api/products/p-equal", new
        {
            name = "Equal Cake", price = 100m, costPrice = 30m, discountPercent = 12.5m,
            unit = "pcs", trackInventory = true, isActive = true
        });
        Assert.Equal(HttpStatusCode.NoContent, update.StatusCode);

        var products = JsonDocument.Parse(await owner.GetStringAsync("/api/products")).RootElement;
        var equal = products.EnumerateArray().Single(p => p.GetProperty("id").GetString() == "p-equal");
        Assert.Equal(12.5m, equal.GetProperty("discountPercent").GetDecimal());

        var invalid = await owner.PutAsJsonAsync("/api/products/p-equal", new
        {
            name = "Equal Cake", price = 100m, discountPercent = 101m, unit = "pcs", trackInventory = true, isActive = true
        });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
    }
}
