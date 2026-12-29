namespace ShopPos.IntegrationTests;

public class OnboardingContractTests(PostgresFixture f) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task EmailActivationAndIndependentProposal()
    {
        using var api = new TestApi(f);
        using var client = api.Device();
        using var staff = api.Device();
        await using var platform = f.Open();
        var reviewer = await platform.Set<AppUser>().FirstAsync();
        await TestApi.Accept(staff, await staff.PostAsJsonAsync("platform/auth/login", new
        { reviewer.UserName, password = await TestApi.Credentials(platform, reviewer) }));
        var applicant = new { fullName = "Owner", userName = "owner", password = Guid.NewGuid().ToString(), email = "owner@example.com" };
        var input = new
        {
            nameAr = "محل",
            nameEn = "Shop",
            mobile = "01000000000",
            slug = "shop",
            applicant,
            proposedType = new { nameAr = "مخبز", nameEn = "Bakery" }
        };
        // Email is required.
        var noEmail = await client.PostAsJsonAsync("registrations", new
        {
            input.nameAr,
            input.nameEn,
            input.mobile,
            input.slug,
            applicant = new { fullName = "Owner", userName = "owner", password = applicant.password },
            input.proposedType
        });
        Assert.Equal(HttpStatusCode.BadRequest, noEmail.StatusCode);

        var response = await client.PostAsJsonAsync("registrations", input);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<JsonElement>();
        var id = created.GetProperty("id").GetGuid();
        Assert.Equal("pending_email", created.GetProperty("status").GetString());
        Assert.True(created.GetProperty("emailSent").GetBoolean());
        var first = Assert.Single(api.Email.Sent);
        Assert.Equal("OWNER@EXAMPLE.COM", first.Email);
        Assert.DoesNotContain("Bakery", await client.GetStringAsync("store-types"));
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("auth/login", applicant)).StatusCode);
        Assert.Contains("pending_email", await (await client.PostAsJsonAsync("registrations/status", applicant)).Content.ReadAsStringAsync());
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.PostAsJsonAsync("registrations/status", applicant with { password = "incorrect" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PostAsJsonAsync("registrations/activate", new { token = "not-a-real-token" })).StatusCode);
        // No admin decision endpoint anymore; activation is by email only.
        Assert.Equal(HttpStatusCode.NotFound,
            (await staff.PostAsJsonAsync($"platform/tenants/{id}/decision", new { approve = true })).StatusCode);
        Assert.Contains("shop", await staff.GetStringAsync("platform/tenants"));

        await using (var failed = f.Open(id))
        {
            await using (var tx = await failed.Database.BeginTransactionAsync())
            {
                await ShopSeeder.Activate(failed, await failed.Set<Tenant>().SingleAsync(), f.Clock.GetUtcNow());
                await tx.RollbackAsync();
            }
            failed.ChangeTracker.Clear();
            Assert.False(await failed.Set<Branch>().AnyAsync());
            Assert.Equal("pending_email", (await failed.Set<Tenant>().SingleAsync()).Status);
        }

        // Resend rotates the token; the first link stops working.
        var resent = await client.PostAsJsonAsync("registrations/resend", applicant);
        Assert.Equal(HttpStatusCode.OK, resent.StatusCode);
        Assert.True((await resent.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("emailSent").GetBoolean());
        Assert.Equal(2, api.Email.Sent.Count);
        var token = api.Email.Sent[1].Token;
        Assert.NotEqual(first.Token, token);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PostAsJsonAsync("registrations/activate", new { token = first.Token })).StatusCode);
        var activated = await client.PostAsJsonAsync("registrations/activate", new { token });
        Assert.Equal(HttpStatusCode.OK, activated.StatusCode);
        Assert.Contains("active", await activated.Content.ReadAsStringAsync());
        // Single use.
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PostAsJsonAsync("registrations/activate", new { token })).StatusCode);

        await TestApi.Accept(client, await client.PostAsJsonAsync("auth/login", applicant));
        Assert.Contains("users.manage", await client.GetStringAsync("me"));
        Assert.Equal(HttpStatusCode.Forbidden, (await client.GetAsync("platform/tenants")).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await staff.GetAsync("users")).StatusCode);
        await using var db = f.Open(id);
        Assert.Single(await db.Set<Branch>().ToArrayAsync());
        Assert.Contains(await db.Set<AuditEntry>().ToArrayAsync(), a => a.Action == "activate" && a.EntityId == id);
        var tenant = await db.Set<Tenant>().SingleAsync();
        Assert.Equal("active", tenant.Status);
        Assert.Null(tenant.ActivationTokenHash);
        Assert.NotNull(tenant.ActivatedAt);
        var type = tenant.StoreTypeId;
        Assert.Equal(HttpStatusCode.NoContent, (await staff.PatchAsJsonAsync($"platform/store-types/{type}", new { status = "approved" })).StatusCode);
        Assert.Contains("Bakery", await client.GetStringAsync("store-types"));

        // Expired token fails; resend issues a fresh one.
        var other = applicant with { userName = "other", email = "other@example.com" };
        var second = await client.PostAsJsonAsync("registrations", input with { applicant = other, slug = "other" });
        Assert.Equal(HttpStatusCode.Created, second.StatusCode);
        var expired = api.Email.Sent[^1].Token;
        f.Clock.Now = f.Clock.Now.AddHours(25);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await client.PostAsJsonAsync("registrations/activate", new { token = expired })).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.PostAsJsonAsync("registrations/resend", other)).StatusCode);
        Assert.Equal(HttpStatusCode.OK,
            (await client.PostAsJsonAsync("registrations/activate", new { token = api.Email.Sent[^1].Token })).StatusCode);
        Assert.Contains("active", await (await client.PostAsJsonAsync("registrations/status", other)).Content.ReadAsStringAsync());
    }
}
