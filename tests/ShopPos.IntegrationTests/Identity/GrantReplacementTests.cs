namespace ShopPos.IntegrationTests;
public class GrantReplacementTests(PostgresFixture f) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task RejectStaleReplacement()
    {
        using var api=new TestApi(f);
        await using var db=f.Open(f.A);
        using var c=await api.Signed(db);
        var created=await c.PostAsJsonAsync("roles",new{nameAr="فريق",nameEn="Team"});
        var url="roles/"+(await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        var grants=new[]{new{code="users.view",scope="own"},new{code="roles.view",scope="all"},new{code="audit.view",scope="all"}};
        Assert.Equal(HttpStatusCode.NoContent,(await c.PutAsJsonAsync(url+"/grants",new{grants,expectedGrants=Array.Empty<object>()})).StatusCode);
        var expectedGrants=(await c.GetFromJsonAsync<JsonElement>(url)).GetProperty("grants");
        Assert.Equal(3,expectedGrants.GetArrayLength());
        var update=new{expectedGrants,grants=grants.Take(2)};
        Assert.Equal(HttpStatusCode.NoContent,(await c.PutAsJsonAsync(url+"/grants",update)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict,(await c.PutAsJsonAsync(url+"/grants",update)).StatusCode);
        Assert.Contains("own",await c.GetStringAsync(url));
        Assert.DoesNotContain("audit.view",await c.GetStringAsync(url));
    }
}
