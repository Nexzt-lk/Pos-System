using System.Net;
using System.Text.Json;

namespace CakeShop.Tests;

// Create, update, list and delete for /api/expenses, including the fields the desktop already keeps
// (supplier, invoice, payment method) and the shop and role rules. Each test class gets its own database.
public sealed class ExpenseEndpointTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    private static async Task<JsonElement> Json(HttpResponseMessage response, HttpStatusCode expected = HttpStatusCode.OK)
    {
        Assert.Equal(expected, response.StatusCode);
        return JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.Clone();
    }

    private async Task<string> CreateAsync(HttpClient client, object body)
    {
        var created = await Json(await client.PostAsJsonAsync("/api/expenses", body));
        return created.GetProperty("id").GetString()!;
    }

    [Fact]
    public async Task Create_keeps_every_field_and_takes_the_user_and_shop_from_the_session()
    {
        using var client = await api.ClientAsync("manager-a");
        var created = await Json(await client.PostAsJsonAsync("/api/expenses", new
        {
            description = "  Flour delivery ", amount = 75.50m, expenseDate = "2026-11-05", category = "Supplies",
            supplierId = "s-flour", supplierName = "Flour Co", invoiceNo = "INV-77", paymentMethod = "CARD",
            addedBy = "someone-else" // ignored: the signed-in user is recorded instead
        }));
        Assert.Equal("Flour delivery", created.GetProperty("description").GetString());
        Assert.Equal(75.50m, created.GetProperty("amount").GetDecimal());
        Assert.Equal("2026-11-05", created.GetProperty("expenseDate").GetString());
        Assert.Equal("Supplies", created.GetProperty("category").GetString());
        Assert.Equal("s-flour", created.GetProperty("supplierId").GetString());
        Assert.Equal("INV-77", created.GetProperty("invoiceNo").GetString());
        Assert.Equal("CARD", created.GetProperty("paymentMethod").GetString());
        Assert.Equal("t-manager", created.GetProperty("addedBy").GetString());
        Assert.Equal(ApiFactory.ShopA, created.GetProperty("shopId").GetString());
        Assert.False(string.IsNullOrEmpty(created.GetProperty("localId").GetString()));

        var stored = await Json(await client.GetAsync("/api/expenses/" + created.GetProperty("id").GetString()));
        Assert.Equal("INV-77", stored.GetProperty("invoiceNo").GetString());
        Assert.Equal("CARD", stored.GetProperty("paymentMethod").GetString());
        Assert.Equal("t-manager", stored.GetProperty("addedBy").GetString());
    }

    [Fact]
    public async Task Create_defaults_the_payment_method_and_category()
    {
        using var client = await api.ClientAsync("owner-a");
        var created = await Json(await client.PostAsJsonAsync("/api/expenses", new { description = "Plain", amount = 10m, expenseDate = "2026-11-06" }));
        Assert.Equal("CASH", created.GetProperty("paymentMethod").GetString());
        Assert.Equal("Other", created.GetProperty("category").GetString());
    }

    [Theory]
    [InlineData(0, "Valid", "CASH")]
    [InlineData(-5, "Valid", "CASH")]
    [InlineData(10, "   ", "CASH")]
    [InlineData(10, "Valid", "CHEQUE")]
    [InlineData(10.123, "Valid", "CASH")]
    public async Task Create_rejects_invalid_input(double amount, string description, string method)
    {
        using var client = await api.ClientAsync("owner-a");
        var response = await client.PostAsJsonAsync("/api/expenses", new { description, amount, expenseDate = "2026-11-06", paymentMethod = method });
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_cannot_use_another_shops_supplier_or_a_forged_shop()
    {
        using var client = await api.ClientAsync("owner-a");
        Assert.Equal(HttpStatusCode.NotFound,
            (await client.PostAsJsonAsync("/api/expenses", new { description = "x", amount = 5m, expenseDate = "2026-11-06", supplierId = "s-other" })).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,
            (await client.PostAsJsonAsync("/api/expenses", new { description = "x", amount = 5m, expenseDate = "2026-11-06", shopId = ApiFactory.ShopB })).StatusCode);
    }

    [Fact]
    public async Task Writes_are_refused_for_cashiers_and_anonymous_users()
    {
        using var cashier = await api.ClientAsync("cashier-a");
        using var anonymous = await api.ClientAsync(null);
        var body = new { description = "x", amount = 5m, expenseDate = "2026-11-06" };
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.PostAsJsonAsync("/api/expenses", body)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.PutAsJsonAsync("/api/expenses/e-power", body)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.DeleteAsync("/api/expenses/e-power")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.PostAsJsonAsync("/api/expenses", body)).StatusCode);
    }

    [Fact]
    public async Task Update_changes_the_editable_fields_and_keeps_the_rest()
    {
        using var client = await api.ClientAsync("manager-a");
        var id = await CreateAsync(client, new { description = "Before", amount = 20m, expenseDate = "2026-11-07", category = "Rent", supplierId = "s-flour", supplierName = "Flour Co" });
        var updated = await Json(await client.PutAsJsonAsync("/api/expenses/" + id, new
        {
            description = "After", amount = 33.30m, expenseDate = "2026-11-08", category = "Repairs", invoiceNo = "INV-2", paymentMethod = "TRANSFER"
        }));
        Assert.Equal("After", updated.GetProperty("description").GetString());
        Assert.Equal(33.30m, updated.GetProperty("amount").GetDecimal());
        Assert.Equal("2026-11-08", updated.GetProperty("expenseDate").GetString());
        Assert.Equal("TRANSFER", updated.GetProperty("paymentMethod").GetString());
        Assert.Equal("INV-2", updated.GetProperty("invoiceNo").GetString());
        Assert.Equal("t-manager", (await Json(await client.GetAsync("/api/expenses/" + id))).GetProperty("addedBy").GetString());
    }

    [Fact]
    public async Task Update_and_delete_cannot_touch_another_shops_expense()
    {
        using var client = await api.ClientAsync("owner-a");
        var body = new { description = "hijack", amount = 1m, expenseDate = "2026-11-06" };
        Assert.Equal(HttpStatusCode.NotFound, (await client.PutAsJsonAsync("/api/expenses/e-other", body)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync("/api/expenses/e-other")).StatusCode);
        using var owner = await api.ClientAsync("owner-b");
        Assert.Equal("Other shop rent", (await Json(await owner.GetAsync("/api/expenses/e-other"))).GetProperty("description").GetString());
    }

    [Fact]
    public async Task Delete_removes_the_expense()
    {
        using var client = await api.ClientAsync("owner-a");
        var id = await CreateAsync(client, new { description = "Temp", amount = 4m, expenseDate = "2026-11-09" });
        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync("/api/expenses/" + id)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.GetAsync("/api/expenses/" + id)).StatusCode);
    }

    [Fact]
    public async Task List_is_newest_first_limited_to_the_callers_shop_and_filterable()
    {
        using var client = await api.ClientAsync("owner-a");
        var all = await Json(await client.GetAsync("/api/expenses"));
        var ids = all.EnumerateArray().Select(e => e.GetProperty("id").GetString()!).ToList();
        Assert.DoesNotContain("e-other", ids);
        var dates = all.EnumerateArray().Select(e => e.GetProperty("expenseDate").GetString()!).ToList();
        Assert.Equal(dates.OrderByDescending(d => d, StringComparer.Ordinal).ToList(), dates);

        async Task<string[]> Ids(string query) =>
            (await Json(await client.GetAsync("/api/expenses?" + query))).EnumerateArray().Select(e => e.GetProperty("id").GetString()!).ToArray();
        Assert.Equal(new[] { "e-misc", "e-rent" }.OrderBy(x => x), (await Ids("from=2020-01-01&to=2020-01-31")).OrderBy(x => x));
        Assert.Equal(new[] { "e-rent" }, await Ids("from=2020-01-01&to=2020-01-31&category=rent"));
        Assert.Equal(new[] { "e-water" }, await Ids("search=water"));
        Assert.Equal(new[] { "e-misc", "e-rent" }.OrderBy(x => x), (await Ids("from=2020-01-01&to=2020-01-31&category=all")).OrderBy(x => x));
        Assert.Empty(await Ids("search=no-such-text"));
    }

    [Theory]
    [InlineData("from=bad")]
    [InlineData("to=2026-02-31")]
    [InlineData("from=2026-12-01&to=2026-11-01")]
    public async Task List_rejects_bad_dates(string query)
    {
        using var client = await api.ClientAsync("owner-a");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/expenses?" + query)).StatusCode);
    }
}
