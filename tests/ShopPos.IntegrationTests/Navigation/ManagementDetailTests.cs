using System.Text.Json.Nodes;
namespace ShopPos.IntegrationTests;
public class ManagementDetailTests(PostgresFixture f) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task ScopedDetailsAndTree()
    {
        using var api = new TestApi(f);
        await using var db = f.Open(f.A);
        await using var other = f.Open(f.B);
        using var c = await api.Signed(db);
        foreach(var path in new[]{"pages/"+(await other.Set<Page>().FirstAsync()).Id,"roles/"+(await other.Set<Role>().FirstAsync()).Id,"roles/"+Guid.NewGuid()})
            Assert.Equal(HttpStatusCode.NotFound,(await c.GetAsync(path)).StatusCode);
        var id = (await db.Set<Page>().SingleAsync(p=>p.Route=="/users")).Id;
        var url="pages/"+id;
        var row=JsonNode.Parse(await c.GetStringAsync(url))!;
        row["titleEn"]="Staff";
        Assert.Equal(HttpStatusCode.NoContent,(await c.PutAsJsonAsync(url,row)).StatusCode);
        Assert.Contains("Staff",await c.GetStringAsync(url));
        row["parentId"]=id;
        Assert.False((await c.PutAsJsonAsync(url,row)).IsSuccessStatusCode);
        Assert.Contains("Staff",await c.GetStringAsync("me/menu"));
        Assert.Contains("page.edit",await c.GetStringAsync("audit?action=page.edit"));
        await db.Set<RolePermission>().ExecuteDeleteAsync();
        Assert.Equal(HttpStatusCode.Forbidden,(await c.GetAsync(url)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden,(await c.GetAsync("roles/"+Guid.NewGuid())).StatusCode);
    }
}
