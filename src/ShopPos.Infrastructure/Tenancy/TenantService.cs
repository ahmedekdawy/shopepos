using System.Diagnostics;
using System.Text.Json;

namespace ShopPos.Infrastructure;

public sealed class TenantService(ShopPosDbContext db, RequestContext context) : ITenancy
{
    public object Tenants(ListRequest query)
    {
        if (!context.IsPlatform) throw new ApiError(403, "forbidden");
        var g = query.Grid;
        var term = g.Term;
        var rows = db.Set<Tenant>().IgnoreQueryFilters();
        if (term != "") rows = rows.Where(t => t.NameAr!.Contains(term) || t.NameEn!.ToLower().Contains(term) || t.Slug.ToLower().Contains(term));
        if (g.Status != null) rows = rows.Where(t => t.Status == g.Status);
        var ordered = g.Sort == null ? rows.OrderBy(t => t.Slug)
            : g.Order(rows, "name", t => g.English ? t.NameEn ?? t.NameAr : t.NameAr ?? t.NameEn, t => t.Id);
        return query.Slice(ordered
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

    public async Task Delete(Guid id, string confirmSlug, DateTimeOffset now, CancellationToken ct)
    {
        if (!context.IsPlatform) throw new ApiError(403, "forbidden");
        var actor = context.UserId!.Value;
        var tenant = await db.Set<Tenant>()
            .FromSql($"select * from tenant where id={id} for update")
            .IgnoreQueryFilters().SingleOrDefaultAsync(ct) ?? throw new ApiError(404, "missing");
        if (!string.Equals(confirmSlug, tenant.Slug, StringComparison.Ordinal))
            throw new ApiError(400, "confirm_slug");
        // Store types this tenant proposed: cleaned up after the tenant row
        // is gone (see below), so remember them before unlinking.
        var proposed = await db.Set<StoreType>().IgnoreQueryFilters()
            .Where(x => x.ProposedByTenantId == id).Select(x => x.Id).ToArrayAsync(ct);
        // Audit first, platform-scoped (tenant_id null) so it survives the
        // deletion; the guard only allows that before BindShop.
        db.Add(new AuditEntry
        {
            TenantId = null,
            ActorId = actor,
            Action = "delete",
            Entity = "tenant",
            EntityId = tenant.Id,
            CreatedAt = now,
            TraceId = Activity.Current?.TraceId.ToString() ?? Guid.NewGuid().ToString(),
            OldValues = JsonSerializer.Serialize(new { tenant.Slug, tenant.NameAr, tenant.NameEn, tenant.Status })
        });
        await db.SaveChangesAsync(ct);
        context.BindShop(id);
        // Hard delete, children first. Every tenant-owned table in the model:
        // push_delivery, support_reply, support_ticket, uploaded_file,
        // notification, notification_preference, push_subscription, page,
        // user_role, role_permission, role, refresh_token,
        // password_change_challenge, auth_session, audit_log (tenant rows),
        // setting, branch, platform_grant (defensive), app_user, tenant.
        // Credential rows are matched by user too, in case tenant_id is null.
        await db.Database.ExecuteSqlAsync($"delete from push_delivery where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from support_reply where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from support_ticket where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from uploaded_file where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from notification where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from notification_preference where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from push_subscription where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"update page set parent_id=null where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from page where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from user_role where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from role_permission where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from role where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync(
            $"update refresh_token set replaced_by_id=null where tenant_id={id} or user_id in (select id from app_user where tenant_id={id})", ct);
        await db.Database.ExecuteSqlAsync(
            $"delete from refresh_token where tenant_id={id} or user_id in (select id from app_user where tenant_id={id})", ct);
        await db.Database.ExecuteSqlAsync(
            $"delete from password_change_challenge where tenant_id={id} or user_id in (select id from app_user where tenant_id={id})", ct);
        await db.Database.ExecuteSqlAsync(
            $"delete from auth_session where tenant_id={id} or user_id in (select id from app_user where tenant_id={id})", ct);
        await db.Database.ExecuteSqlAsync($"delete from audit_log where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from setting where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from branch where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync(
            $"delete from platform_grant where user_id in (select id from app_user where tenant_id={id})", ct);
        await db.Database.ExecuteSqlAsync($"update store_type set proposed_by_tenant_id=null where proposed_by_tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from app_user where tenant_id={id}", ct);
        await db.Database.ExecuteSqlAsync($"delete from tenant where id={id}", ct);
        // Proposed store types: delete unapproved ones no other tenant uses;
        // approved or shared types stay in the global list (proposer nulled).
        foreach (var typeId in proposed)
            await db.Database.ExecuteSqlAsync($"""
                delete from store_type where id={typeId} and status <> 'approved'
                and not exists (select 1 from tenant where store_type_id={typeId})
                """, ct);
        db.ChangeTracker.Clear();
    }
}
