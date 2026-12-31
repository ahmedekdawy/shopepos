namespace ShopPos.IntegrationTests;
public class GridContractTests(PostgresFixture f) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task ScopedReads()
    {
        using var api = new TestApi(f);
        await using var db = f.Open(f.A);
        using var c = await api.Signed(db);
        var admin = await db.Set<Role>().SingleAsync(r => r.SystemKey == "Admin");
        var page = await c.GetFromJsonAsync<JsonElement>($"users?roleId={admin.Id}&sort=userName&pageSize=1&direction=desc");
        Assert.Equal(1, page.GetProperty("total").GetInt32());
        Assert.Single(page.GetProperty("items").EnumerateArray());
        Assert.DoesNotContain("grants", await c.GetStringAsync("users/role-options"));
        await using var other = f.Open(f.B);
        var foreign = (await other.Set<Role>().FirstAsync()).Id;
        Assert.Equal(0,(await c.GetFromJsonAsync<JsonElement>($"users?roleId={foreign}")).GetProperty("total").GetInt32());
        Assert.Equal(HttpStatusCode.BadRequest,(await c.GetAsync("users?sort=email")).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,(await c.GetAsync("audit?from=2026-01-02&to=2026-01-01")).StatusCode);
        foreach (var path in new[]{"roles?sort=name","pages?sort=title","support/tickets?sort=subject","audit?sort=createdAt"})
            Assert.Equal(HttpStatusCode.OK,(await c.GetAsync(path+"&direction=desc&pageSize=20")).StatusCode);
        await db.Set<RolePermission>().ExecuteDeleteAsync();
        Assert.Equal(HttpStatusCode.Forbidden,(await c.GetAsync("users/role-options")).StatusCode);
    }
}
