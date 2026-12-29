namespace ShopPos.IntegrationTests;

public class DeleteTenantContractTests(PostgresFixture f) : IClassFixture<PostgresFixture>
{
    [Fact]
    public async Task PlatformAdminDeletesTenantPermanently()
    {
        using var api = new TestApi(f);
        using var client = api.Device();
        using var staff = api.Device();
        await using var platform = f.Open();
        var admin = await platform.Set<AppUser>().FirstAsync(x => x.Id == f.Platform);
        await TestApi.Accept(staff, await staff.PostAsJsonAsync("platform/auth/login", new
        { admin.UserName, password = await TestApi.Credentials(platform, admin) }));

        var applicant = new
        {
            fullName = "Owner",
            userName = "delete-owner",
            password = Guid.NewGuid().ToString(),
            email = "delete-owner@example.com"
        };
        var input = new
        {
            nameAr = "محل للحذف",
            nameEn = "Delete Me",
            mobile = "01000000000",
            slug = "delete-me",
            applicant,
            proposedType = new { nameAr = "نوع مؤقت", nameEn = "Temporary Type" }
        };
        var created = await client.PostAsJsonAsync("registrations", input);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var id = (await created.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid();
        Assert.Equal(HttpStatusCode.OK,
            (await client.PostAsJsonAsync("registrations/activate", new { token = api.Email.Sent[^1].Token })).StatusCode);
        await TestApi.Accept(client, await client.PostAsJsonAsync("auth/login", applicant));

        // Extra tenant data beyond the seeded branch/roles/pages/settings.
        await using (var seed = f.Open(id))
        {
            seed.Add(new Branch { TenantId = id, NameAr = "فرع", NameEn = "Extra" });
            seed.Add(new Notification
            {
                TenantId = id,
                UserId = (await seed.Set<AppUser>().SingleAsync()).Id,
                Type = "test",
                TitleAr = "تنبيه",
                TitleEn = "Note",
                BodyAr = "نص",
                BodyEn = "Body",
                Link = "/",
                InApp = true,
                CreatedAt = f.Clock.GetUtcNow()
            });
            await seed.SaveChangesAsync();
        }
        var proposedType = await platform.Set<StoreType>().IgnoreQueryFilters()
            .SingleAsync(x => x.ProposedByTenantId == id);

        var path = $"platform/tenants/{id}/delete";
        // A tenant user can never delete, not even his own shop.
        Assert.Equal(HttpStatusCode.Forbidden,
            (await client.PostAsJsonAsync(path, new { confirmSlug = "delete-me" })).StatusCode);
        // Unknown tenant.
        Assert.Equal(HttpStatusCode.NotFound,
            (await staff.PostAsJsonAsync($"platform/tenants/{Guid.NewGuid()}/delete", new { confirmSlug = "x" })).StatusCode);
        // Wrong or missing confirmation deletes nothing.
        Assert.Equal(HttpStatusCode.BadRequest,
            (await staff.PostAsJsonAsync(path, new { confirmSlug = "wrong" })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest,
            (await staff.PostAsJsonAsync(path, new { })).StatusCode);
        await using (var intact = f.Open(id))
        {
            Assert.True(await intact.Set<Tenant>().AnyAsync());
            Assert.Equal(2, await intact.Set<Branch>().CountAsync());
        }

        Assert.Equal(HttpStatusCode.NoContent,
            (await staff.PostAsJsonAsync(path, new { confirmSlug = "delete-me" })).StatusCode);

        // Tenant, users and owned data are gone; login fails.
        Assert.Equal(HttpStatusCode.Unauthorized, (await api.Device().PostAsJsonAsync("auth/login", applicant)).StatusCode);
        await using (var gone = f.Open(id))
        {
            Assert.False(await gone.Set<Tenant>().IgnoreQueryFilters().AnyAsync(x => x.Id == id));
            Assert.False(await gone.Set<AppUser>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<Branch>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<Role>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<Page>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<Setting>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<Notification>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<AuthSession>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
            Assert.False(await gone.Set<AuditEntry>().IgnoreQueryFilters().AnyAsync(x => x.TenantId == id));
        }
        // Unapproved proposed type used only by this tenant is deleted too.
        Assert.False(await platform.Set<StoreType>().IgnoreQueryFilters().AnyAsync(x => x.Id == proposedType.Id));
        // The deletion audit entry survives, platform-scoped.
        var audit = await platform.Set<AuditEntry>().IgnoreQueryFilters()
            .SingleAsync(x => x.Action == "delete" && x.EntityId == id);
        Assert.Null(audit.TenantId);
        Assert.Equal(f.Platform, audit.ActorId);
        Assert.Contains("delete-me", audit.OldValues);
        // The other seeded tenant is untouched.
        await using (var other = f.Open(f.B))
        {
            Assert.True(await other.Set<Tenant>().AnyAsync());
            Assert.True(await other.Set<Branch>().AnyAsync());
            Assert.True(await other.Set<AppUser>().AnyAsync());
        }
        // Slug, username and email are reusable after deletion.
        var again = await api.Device().PostAsJsonAsync("registrations", input);
        Assert.Equal(HttpStatusCode.Created, again.StatusCode);
    }
}
