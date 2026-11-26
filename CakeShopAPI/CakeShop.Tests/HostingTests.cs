using System.Net;

namespace CakeShop.Tests;

// The desktop shell opens http://127.0.0.1:5292/ — the API serves the built screens and the data from one origin.
public sealed class HostingTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Health_is_open_without_login()
    {
        using var client = await api.ClientAsync(null);
        var response = await client.GetAsync("/api/health");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("\"ok\"", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("/")]
    [InlineData("/index.html")]
    [InlineData("/orders")]             // a screen route: the single-page app handles it
    [InlineData("/reports/2026/11")]
    public async Task Screens_are_served_without_login(string path)
    {
        using var client = await api.ClientAsync(null);
        var response = await client.GetAsync(path);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Contains("Nexzt POS", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Static_assets_are_served()
    {
        using var client = await api.ClientAsync(null);
        var response = await client.GetAsync("/assets/app.js");
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.True(response.Content.Headers.ContentType?.MediaType?.Contains("javascript") == true, "type=" + response.Content.Headers.ContentType + " body=" + await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("/api/does-not-exist")]
    [InlineData("/api")]
    public async Task Unknown_api_paths_never_return_the_screens(string path)
    {
        using var client = await api.ClientAsync(null);
        var response = await client.GetAsync(path);
        Assert.NotEqual(HttpStatusCode.OK, response.StatusCode);
        Assert.DoesNotContain("Nexzt POS", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Data_still_requires_login()
    {
        using var client = await api.ClientAsync(null);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/products")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/reports/analytics")).StatusCode);
    }
}

public sealed class ShutdownRouteTests(ApiFactory api) : IClassFixture<ApiFactory>
{
    [Fact]
    public async Task Shutdown_does_not_exist_unless_the_shell_configured_a_secret()
    {
        using var client = await api.ClientAsync(null);
        var response = await client.PostAsync("/api/shutdown", null);
        Assert.NotEqual(HttpStatusCode.OK, response.StatusCode);
        using var withToken = new HttpRequestMessage(HttpMethod.Post, "/api/shutdown");
        withToken.Headers.Add("X-Shutdown-Token", "guess");
        Assert.NotEqual(HttpStatusCode.OK, (await client.SendAsync(withToken)).StatusCode);
    }
}
