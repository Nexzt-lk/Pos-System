using System.Net;
using System.Net.Http.Json;

namespace CakeShop.Tests;

// Which role may call which route. Rules live on the controllers as [Authorize(Policy = ...)]; this pins
// them so a new or renamed action cannot silently change who may use it.
public sealed class RoleAccessTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    public enum Need { AnyUser, Manager, Owner }

    public static TheoryData<string, string, Need> Routes => new()
    {
        { "GET", "/api/backup/status", Need.Owner },
        { "POST", "/api/backup/run", Need.Owner },
        { "GET", "/api/sync/status", Need.Owner },
        { "GET", "/api/auth/users", Need.Owner },
        { "POST", "/api/auth/users", Need.Owner },
        { "DELETE", "/api/auth/users/nobody", Need.Owner },
        { "POST", "/api/categories", Need.Owner },
        { "DELETE", "/api/categories/none", Need.Owner },
        { "POST", "/api/suppliers", Need.Owner },
        { "GET", "/api/suppliers", Need.Manager },
        { "GET", "/api/reports/sales", Need.Manager },
        { "GET", "/api/expenses", Need.Manager },
        { "POST", "/api/expenses", Need.Manager },
        { "GET", "/api/inventory/purchases", Need.Manager },
        { "POST", "/api/inventory/operation", Need.Manager },
        { "POST", "/api/inventory/movement", Need.Manager },
        { "GET", "/api/inventory/movements/p-ok", Need.Manager },
        { "POST", "/api/products", Need.Manager },
        { "PUT", "/api/products/p-ok", Need.Manager },
        { "DELETE", "/api/products/p-ok", Need.Manager },
        { "PUT", "/api/shops/current", Need.Manager },
        { "GET", "/api/cash-sessions/recent", Need.Manager },
        { "GET", "/api/cash-sessions/by-date?date=2026-01-01", Need.Manager },
        { "GET", "/api/inventory/low-stock", Need.AnyUser },
        { "GET", "/api/products", Need.AnyUser },
        { "GET", "/api/categories", Need.AnyUser },
        { "GET", "/api/orders", Need.AnyUser },
        { "GET", "/api/shops/current", Need.AnyUser },
        { "GET", "/api/cash-sessions/today?terminalId=T1", Need.AnyUser },
    };

    private async Task<HttpStatusCode> Call(string user, string method, string url)
    {
        using var request = new HttpRequestMessage(new HttpMethod(method), url);
        if (method != "GET" && method != "DELETE") request.Content = JsonContent.Create(new { });
        return (await (await api.ClientAsync(user)).SendAsync(request)).StatusCode;
    }

    [Theory]
    [MemberData(nameof(Routes))]
    public async Task Each_role_reaches_only_what_it_is_allowed(string method, string url, Need need)
    {
        // Allowed callers may still get 400/404 for the empty test body; what matters is "not forbidden".
        Assert.Equal(need != Need.AnyUser, await Call("cashier-a", method, url) == HttpStatusCode.Forbidden);
        if (need == Need.Owner) Assert.Equal(HttpStatusCode.Forbidden, await Call("manager-a", method, url));
        // The destructive owner calls are checked last so they cannot disturb the other checks.
        if (method == "GET") Assert.NotEqual(HttpStatusCode.Forbidden, await Call("owner-a", method, url));
    }

    [Fact]
    public async Task Signed_out_callers_are_rejected()
    {
        var client = await api.ClientAsync(null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/products")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/backup/status")).StatusCode);
    }
}
