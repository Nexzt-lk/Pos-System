using System.Net;
using System.Text.Json;

namespace CakeShop.Tests;

public sealed class StockAndExpenseEndpointTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    private static async Task<JsonElement> Json(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.Clone();
    }
    private static string[] Ids(JsonElement array, string property) =>
        array.EnumerateArray().Select(x => x.GetProperty(property).GetString()!).ToArray();

    // ---------------------------------------------------------------- GET /api/inventory/low-stock
    [Fact]
    public async Task LowStock_requires_login()
    {
        using var client = await api.ClientAsync(null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/inventory/low-stock")).StatusCode);
    }

    [Fact]
    public async Task LowStock_lists_only_tracked_active_products_of_the_callers_shop_lowest_first()
    {
        using var client = await api.ClientAsync("cashier-a"); // cashiers may read low stock
        var rows = await Json(await client.GetAsync("/api/inventory/low-stock"));
        // no inventory row counts as 0 stock; stock equal to the minimum counts as low
        Assert.Equal(new[] { "p-noinv", "p-low", "p-equal" }, Ids(rows, "productId"));
        var low = rows.EnumerateArray().First(r => r.GetProperty("productId").GetString() == "p-low");
        Assert.Equal("Low Cake", low.GetProperty("productName").GetString());
        Assert.Equal(2m, low.GetProperty("currentStock").GetDecimal());
        Assert.Equal(5m, low.GetProperty("minQuantity").GetDecimal());
    }

    [Fact]
    public async Task LowStock_ignores_a_shop_id_sent_by_the_client()
    {
        using var client = await api.ClientAsync("owner-b");
        var rows = await Json(await client.GetAsync($"/api/inventory/low-stock?shopId={ApiFactory.ShopA}"));
        Assert.Equal(new[] { "p-other" }, Ids(rows, "productId"));
    }

    // ---------------------------------------------------------------- GET /api/inventory/purchases
    [Fact]
    public async Task Purchases_rejects_cashiers_and_anonymous_users()
    {
        using var anonymous = await api.ClientAsync(null);
        using var cashier = await api.ClientAsync("cashier-a");
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/inventory/purchases")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.GetAsync("/api/inventory/purchases")).StatusCode);
    }

    [Fact]
    public async Task Purchases_returns_only_IN_movements_of_the_shop_newest_first_with_costs()
    {
        using var client = await api.ClientAsync("manager-a");
        var rows = await Json(await client.GetAsync("/api/inventory/purchases"));
        Assert.Equal(new[] { "m-direct", "m-flour" }, Ids(rows, "id")); // no SALE, OUT or other-shop rows
        var flour = rows.EnumerateArray().First(r => r.GetProperty("id").GetString() == "m-flour");
        Assert.Equal("Flour Co", flour.GetProperty("supplierName").GetString());
        Assert.Equal("INV-1", flour.GetProperty("invoiceNo").GetString());
        Assert.Equal(12.5m, flour.GetProperty("costPerUnit").GetDecimal());
        Assert.Equal(125m, flour.GetProperty("totalCost").GetDecimal());
        var direct = rows.EnumerateArray().First(r => r.GetProperty("id").GetString() == "m-direct");
        Assert.Equal("Direct Purchase", direct.GetProperty("supplierName").GetString());
        Assert.Equal(30m, direct.GetProperty("costPerUnit").GetDecimal());   // falls back to the product cost
        Assert.Equal(120m, direct.GetProperty("totalCost").GetDecimal());    // quantity 4 x 30.00
    }

    [Theory]
    [InlineData("from=2026-11-15", "m-direct")]
    [InlineData("to=2026-11-15", "m-flour")]
    [InlineData("productId=p-low", "m-direct")]
    [InlineData("supplierId=s-flour", "m-flour")]
    [InlineData("supplierId=FLOUR%20CO", "m-flour")]
    [InlineData("search=INV-1", "m-flour")]
    [InlineData("search=weekly", "m-flour")]
    [InlineData("productId=all&supplierId=all", "m-direct,m-flour")]
    [InlineData("search=nothing-matches", "")]
    public async Task Purchases_applies_filters(string query, string expected)
    {
        using var client = await api.ClientAsync("owner-a");
        var rows = await Json(await client.GetAsync("/api/inventory/purchases?" + query));
        Assert.Equal(expected.Length == 0 ? Array.Empty<string>() : expected.Split(','), Ids(rows, "id"));
    }

    [Theory]
    [InlineData("from=15-11-2026")]
    [InlineData("to=2026-13-01")]
    [InlineData("from=2026-12-01&to=2026-11-01")]
    public async Task Purchases_rejects_bad_dates(string query)
    {
        using var client = await api.ClientAsync("manager-a");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/inventory/purchases?" + query)).StatusCode);
    }

    [Fact]
    public async Task Purchases_cannot_read_another_shop()
    {
        using var client = await api.ClientAsync("owner-a");
        // a forged shop id is refused outright, never silently honoured
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync($"/api/inventory/purchases?shopId={ApiFactory.ShopB}")).StatusCode);
        using var other = await api.ClientAsync("owner-b");
        Assert.Equal(new[] { "m-other" }, Ids(await Json(await other.GetAsync("/api/inventory/purchases")), "id"));
    }

    // ---------------------------------------------------------------- GET /api/expenses/{id}
    [Fact]
    public async Task ExpenseById_returns_the_full_record()
    {
        using var client = await api.ClientAsync("manager-a");
        var e = await Json(await client.GetAsync("/api/expenses/e-power"));
        Assert.Equal("e-power", e.GetProperty("id").GetString());
        Assert.Equal(ApiFactory.ShopA, e.GetProperty("shopId").GetString());
        Assert.Equal("Utilities", e.GetProperty("category").GetString());
        Assert.Equal("Electricity", e.GetProperty("description").GetString());
        Assert.Equal(100.10m, e.GetProperty("amount").GetDecimal());
        Assert.Equal(api.Today, e.GetProperty("expenseDate").GetString());
        Assert.Equal("Flour Co", e.GetProperty("supplierName").GetString());
        Assert.Equal("INV-9", e.GetProperty("invoiceNo").GetString());
        Assert.Equal("CARD", e.GetProperty("paymentMethod").GetString());
        Assert.Equal("local-e-power", e.GetProperty("localId").GetString());
    }

    [Fact]
    public async Task ExpenseById_defaults_a_missing_category_to_Other()
    {
        using var client = await api.ClientAsync("owner-a");
        Assert.Equal("Other", (await Json(await client.GetAsync("/api/expenses/e-misc"))).GetProperty("category").GetString());
    }

    [Theory]
    [InlineData("e-other")]   // belongs to another shop
    [InlineData("no-such-id")]
    public async Task ExpenseById_is_404_for_unknown_or_foreign_records(string id)
    {
        using var client = await api.ClientAsync("owner-a");
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/expenses/" + id)).StatusCode);
    }

    [Fact]
    public async Task ExpenseById_rejects_cashiers_and_anonymous_users()
    {
        using var anonymous = await api.ClientAsync(null);
        using var cashier = await api.ClientAsync("cashier-a");
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/expenses/e-power")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.GetAsync("/api/expenses/e-power")).StatusCode);
    }

    // ---------------------------------------------------------------- GET /api/expenses/summary
    [Fact]
    public async Task ExpenseSummary_totals_the_callers_shop_with_exact_decimals()
    {
        using var client = await api.ClientAsync("manager-a");
        var s = await Json(await client.GetAsync("/api/expenses/summary"));
        Assert.Equal(1175.30m, s.GetProperty("totalAmount").GetDecimal()); // 100.10 + 50.20 + 1000 + 25, no other-shop row
        Assert.Equal(4, s.GetProperty("count").GetInt32());
        Assert.Equal(293.825m, s.GetProperty("avgAmount").GetDecimal());
        Assert.Equal(1000m, s.GetProperty("maxAmount").GetDecimal());
        Assert.Equal(150.30m, s.GetProperty("todayTotal").GetDecimal());
        Assert.Equal(2, s.GetProperty("todayCount").GetInt32());
        Assert.Equal(150.30m, s.GetProperty("monthTotal").GetDecimal());
        var breakdown = s.GetProperty("categoryBreakdown").EnumerateArray().ToArray();
        Assert.Equal(new[] { "Rent", "Utilities", "Other" }, breakdown.Select(c => c.GetProperty("category").GetString()));
        Assert.Equal(new[] { 1000m, 150.30m, 25m }, breakdown.Select(c => c.GetProperty("total").GetDecimal()));
        Assert.Equal(new[] { 1, 2, 1 }, breakdown.Select(c => c.GetProperty("count").GetInt32()));
    }

    [Fact]
    public async Task ExpenseSummary_date_range_limits_the_totals_but_not_today_or_month()
    {
        using var client = await api.ClientAsync("owner-a");
        var s = await Json(await client.GetAsync("/api/expenses/summary?from=2020-01-01&to=2020-01-31"));
        Assert.Equal(1025m, s.GetProperty("totalAmount").GetDecimal());
        Assert.Equal(2, s.GetProperty("count").GetInt32());
        Assert.Equal(150.30m, s.GetProperty("todayTotal").GetDecimal());
    }

    [Fact]
    public async Task ExpenseSummary_for_an_empty_range_is_all_zero()
    {
        using var client = await api.ClientAsync("owner-a");
        var s = await Json(await client.GetAsync("/api/expenses/summary?from=2019-01-01&to=2019-01-02"));
        Assert.Equal(0m, s.GetProperty("totalAmount").GetDecimal());
        Assert.Equal(0, s.GetProperty("count").GetInt32());
        Assert.Equal(0m, s.GetProperty("avgAmount").GetDecimal());
        Assert.Empty(s.GetProperty("categoryBreakdown").EnumerateArray());
    }

    [Fact]
    public async Task ExpenseSummary_ignores_another_shops_data()
    {
        using var client = await api.ClientAsync("owner-b");
        Assert.Equal(999m, (await Json(await client.GetAsync("/api/expenses/summary"))).GetProperty("totalAmount").GetDecimal());
    }

    [Theory]
    [InlineData("from=bad")]
    [InlineData("to=2026-02-31")]
    [InlineData("from=2026-12-01&to=2026-11-01")]
    public async Task ExpenseSummary_rejects_bad_dates(string query)
    {
        using var client = await api.ClientAsync("manager-a");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/expenses/summary?" + query)).StatusCode);
    }

    [Fact]
    public async Task ExpenseSummary_rejects_cashiers_and_anonymous_users()
    {
        using var anonymous = await api.ClientAsync(null);
        using var cashier = await api.ClientAsync("cashier-a");
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/expenses/summary")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.GetAsync("/api/expenses/summary")).StatusCode);
    }
}
