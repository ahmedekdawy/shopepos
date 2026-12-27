using System.Diagnostics;
using System.Text.Json;

namespace ShopPos.Infrastructure;

public sealed class TenantService(ShopPosDbContext db, RequestContext context) : ITenancy
{
    public object Tenants(ListRequest query)
    {
        if (!context.IsPlatform) throw new ApiError(403, "forbidden");
        return query.Slice(db.Set<Tenant>().IgnoreQueryFilters().OrderBy(t => t.Slug)
            .Select(t => new { t.Id, t.Slug, t.NameAr, t.NameEn, t.Mobile, t.Status, t.StoreTypeId, t.RejectionReason }));
    }

    public async Task Register(Tenant shop, AppUser user, StoreType? proposed, CancellationToken ct)
    {
        context.BindShop(shop.Id);
        if (proposed != null)
        {
            // Insert the proposal first and link its proposer at commit.
            await db.Database.ExecuteSqlAsync($"""
                insert into store_type (id,name_ar,name_en,status) values
                ({proposed.Id},{proposed.NameAr},{proposed.NameEn},{proposed.Status})
                """, ct);
        }
        db.Add(shop);
        db.Add(user);
        await db.SaveChangesAsync(ct);
        if (proposed != null)
            await db.Database.ExecuteSqlAsync($"update store_type set proposed_by_tenant_id={shop.Id} where id={proposed.Id}", ct);
    }

    public async Task<bool> Activate(string tokenHash, DateTimeOffset now, CancellationToken ct)
    {
        var tenant = await db.Set<Tenant>()
            .FromSql($"select * from tenant where activation_token_hash={tokenHash} for update")
            .IgnoreQueryFilters().SingleOrDefaultAsync(ct);
        if (tenant == null || !tenant.AwaitingActivation || tenant.ActivationExpiresAt is not { } expires || expires <= now)
            return false;
        context.BindShop(tenant.Id);
        db.Add(new AuditEntry
        {
            TenantId = tenant.Id,
            ActorId = tenant.ApplicantUserId,
            Action = "activate",
            Entity = "tenant",
            EntityId = tenant.Id,
            CreatedAt = now,
            TraceId = Activity.Current?.TraceId.ToString() ?? Guid.NewGuid().ToString(),
            OldValues = JsonSerializer.Serialize(new { tenant.Status }),
            NewValues = JsonSerializer.Serialize(new { Status = "active" })
        });
        await ShopSeeder.Activate(db, tenant, now);
        return true;
    }
}
