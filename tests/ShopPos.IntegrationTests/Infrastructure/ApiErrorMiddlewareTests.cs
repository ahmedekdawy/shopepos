using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.TestHost;
using ShopPos.Api;

namespace ShopPos.IntegrationTests;

public class ApiErrorMiddlewareTests
{
    [Theory]
    [InlineData("Development", true)]
    [InlineData("Production", false)]
    [InlineData("Staging", false)]
    public async Task ExceptionDetailsAreDevelopmentOnly(string environment, bool diagnostics)
    {
        var builder = WebApplication.CreateBuilder(new WebApplicationOptions { EnvironmentName = environment });
        builder.WebHost.UseTestServer();
        await using var app = builder.Build();
        app.UseMiddleware<ApiErrorMiddleware>();
        app.Run((HttpContext _) => throw new InvalidOperationException("diagnostic message"));
        await app.StartAsync();
        using var client = app.GetTestClient();
        client.DefaultRequestHeaders.AcceptLanguage.ParseAdd("en");
        using var response = await client.GetAsync("/");
        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);
        Assert.True(response.Headers.CacheControl?.NoStore);
        Assert.Equal("application/problem+json", response.Content.Headers.ContentType?.MediaType);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("internal", body.GetProperty("code").GetString());
        Assert.Equal("Request failed.", body.GetProperty("title").GetString());
        Assert.False(string.IsNullOrEmpty(body.GetProperty("traceId").GetString()));
        Assert.Equal(diagnostics, body.TryGetProperty("internalMessage", out var message));
        Assert.Equal(diagnostics, body.TryGetProperty("stackTrace", out var stack));
        if (diagnostics)
        {
            Assert.Equal("diagnostic message", message.GetString());
            Assert.Contains(nameof(ApiErrorMiddlewareTests), stack.GetString());
        }
        else
            Assert.DoesNotContain("diagnostic message", body.GetRawText());
    }
}
