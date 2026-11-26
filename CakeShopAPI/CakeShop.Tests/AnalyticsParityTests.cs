using System.Net;
using System.Text.Json;

namespace CakeShop.Tests;

// The golden files in golden/ were produced by the desktop analytics code
// (CakeShopPOS/electron/db/repositories/analyticsQueries.ts) run on a copy of this exact seeded
// database. The API must return the same report, so the report screens work with either backend.
public sealed class AnalyticsParityTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    [Theory]
    [InlineData("custom", "period=custom&startDate=2026-11-01&endDate=2026-11-30")]
    [InlineData("daily", "period=daily&date=2026-11-11")]
    [InlineData("weekly", "period=weekly&date=2026-11-12")]
    [InlineData("monthly", "period=monthly&date=2026-11-15")]
    [InlineData("empty", "period=daily&date=2026-01-01")]
    public async Task Report_matches_the_desktop_report(string golden, string query)
    {
        using var client = await api.ClientAsync("owner-c");
        var response = await client.GetAsync("/api/reports/analytics?" + query);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var actual = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        var expected = JsonDocument.Parse(File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "golden", $"analytics-{golden}.json"))).RootElement;
        var differences = new List<string>();
        Compare(expected, actual, "$", differences);
        Assert.True(differences.Count == 0, string.Join(Environment.NewLine, differences.Take(25)));
    }

    private static void Compare(JsonElement expected, JsonElement actual, string path, List<string> differences)
    {
        if (expected.ValueKind == JsonValueKind.Number && actual.ValueKind == JsonValueKind.Number)
        {
            if (Math.Abs(expected.GetDouble() - actual.GetDouble()) > 1e-6) differences.Add($"{path}: expected {expected.GetRawText()}, got {actual.GetRawText()}");
            return;
        }
        if (expected.ValueKind != actual.ValueKind)
        {
            differences.Add($"{path}: expected {expected.ValueKind} {Short(expected)}, got {actual.ValueKind} {Short(actual)}");
            return;
        }
        switch (expected.ValueKind)
        {
            case JsonValueKind.Object:
                var expectedKeys = expected.EnumerateObject().Select(p => p.Name).OrderBy(n => n, StringComparer.Ordinal).ToList();
                var actualKeys = actual.EnumerateObject().Select(p => p.Name).OrderBy(n => n, StringComparer.Ordinal).ToList();
                foreach (var missing in expectedKeys.Except(actualKeys)) differences.Add($"{path}.{missing}: missing");
                foreach (var extra in actualKeys.Except(expectedKeys)) differences.Add($"{path}.{extra}: unexpected");
                foreach (var key in expectedKeys.Intersect(actualKeys)) Compare(expected.GetProperty(key), actual.GetProperty(key), $"{path}.{key}", differences);
                break;
            case JsonValueKind.Array:
                var e = expected.EnumerateArray().ToList();
                var a = actual.EnumerateArray().ToList();
                if (e.Count != a.Count) { differences.Add($"{path}: expected {e.Count} items, got {a.Count}"); return; }
                for (var i = 0; i < e.Count; i++) Compare(e[i], a[i], $"{path}[{i}]", differences);
                break;
            case JsonValueKind.String:
                if (expected.GetString() != actual.GetString()) differences.Add($"{path}: expected \"{expected.GetString()}\", got \"{actual.GetString()}\"");
                break;
        }
    }

    private static string Short(JsonElement value) { var text = value.GetRawText(); return text.Length > 60 ? text[..60] + "…" : text; }

    // ---- access rules and validation
    [Fact]
    public async Task Report_requires_login_and_a_manager_or_owner()
    {
        using var anonymous = await api.ClientAsync(null);
        using var cashier = await api.ClientAsync("cashier-a");
        Assert.Equal(HttpStatusCode.Unauthorized, (await anonymous.GetAsync("/api/reports/analytics")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await cashier.GetAsync("/api/reports/analytics")).StatusCode);
    }

    [Theory]
    [InlineData("period=yearly")]
    [InlineData("period=daily&date=2026-13-01")]
    [InlineData("period=custom")]
    [InlineData("period=custom&startDate=2026-12-01&endDate=2026-11-01")]
    [InlineData("period=custom&startDate=2025-01-01&endDate=2026-11-01")]
    public async Task Report_rejects_bad_requests(string query)
    {
        using var client = await api.ClientAsync("owner-c");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.GetAsync("/api/reports/analytics?" + query)).StatusCode);
    }

    [Fact]
    public async Task Report_only_sees_the_callers_shop()
    {
        using var client = await api.ClientAsync("owner-a"); // shop A has no sales in November
        var report = JsonDocument.Parse(await client.GetStringAsync("/api/reports/analytics?period=custom&startDate=2026-11-01&endDate=2026-11-30")).RootElement;
        Assert.Equal(0, report.GetProperty("summary").GetProperty("total_orders").GetInt32());
        Assert.Equal(ApiFactory.ShopA, report.GetProperty("branchBreakdown")[0].GetProperty("shopId").GetString());
    }
}
