using MediatR;
using ShopPos.Domain;

namespace ShopPos.Application;

public interface IAdminMutationGuard
{
    Task Lock(string permission, CancellationToken ct);
    Task Check(CancellationToken ct);
    Task<AppUser> Account(Guid id, CancellationToken ct);
}
public static class AdminInvariant
{
    public static bool Active(Guid tenant, AppUser user) => tenant == user.TenantId && user.IsActive;
}
public record UserInput(string? FullName = null, string? UserName = null, string? Password = null, Guid[]? RoleIds = null,
    string? Email = null, string? Phone = null, string? Language = null, bool? IsActive = null);
public record UserChange(Guid? Id, string Action, UserInput Input) : IRequest<object>, IAudited
{
    public string Policy => "users.manage";
    public Change Change { get; set; } = null!;
}
public sealed class UserHandlers(IStore db, RequestContext context, IAdminMutationGuard guard, ICredentials secrets, TimeProvider clock)
    : IRequestHandler<UserChange, object>
{
    public async Task<object> Handle(UserChange r, CancellationToken ct)
    {
        await guard.Lock(r.Policy, ct);
        var tenant = context.TenantId!.Value;
        var data = r.Input;
        var user = r.Id.HasValue ? await guard.Account(r.Id.Value, ct)
            : new AppUser { TenantId = tenant, UserName = data.UserName ?? "", FullName = data.FullName ?? "", PasswordHash = "", IsActive = true };
        var memberships = db.Query<UserRole>().Where(x => x.UserId == user.Id).ToArray();
        var roles = memberships.Select(x => x.RoleId).ToArray();
        object State() => new { user.FullName, user.UserName, user.IsActive, user.Language, user.Email, user.Phone, roles };
        var before = r.Id.HasValue ? State() : null;
        object result = new { user.Id };
        if (r.Action == "create")
        {
            if (!LoginRules.ValidPassword(data.Password)) throw new ApiError(400, "password");
            user.PasswordHash = secrets.HashPassword(user, data.Password!);
            db.AddRow(user);
        }
        if (r.Action is "create" or "edit")
        {
            user.FullName = data.FullName ?? user.FullName;
            user.UserName = data.UserName ?? user.UserName;
            user.Email = data.Email ?? user.Email;
            user.Phone = data.Phone ?? user.Phone;
            user.Language = data.Language ?? user.Language;
            user.IsActive = data.IsActive ?? user.IsActive;
            if (user.Language is not ("ar" or "en") || (r.Action == "create" && user.FullName == null) || user.UserName.Length == 0)
                throw new ApiError(400, "user");
        }
        if (r.Action == "retire") user.IsActive = false;
        if (r.Action == "roles" || r.Action == "create" || (r.Action == "edit" && data.RoleIds != null) || r.Action == "retire")
        {
            roles = r.Action == "retire" ? [] : data.RoleIds?.Distinct().ToArray() ?? [];
            if (db.Query<Role>().Count(x => roles.Contains(x.Id)) != roles.Length) throw new ApiError(404, "missing");
            foreach (var old in memberships.Where(x => !roles.Contains(x.RoleId))) db.RemoveRow(old);
            foreach (var id in roles.Except(memberships.Select(x => x.RoleId)))
                db.AddRow(new UserRole { TenantId = tenant, UserId = user.Id, RoleId = id });
        }
        r.Change = new(r.Action, "user", user.Id, before, State());
        if (!user.IsActive || r.Action == "reset")
        {
            var count = ResetPasswordHandler.Revoke(db, user, clock.GetUtcNow());
            if (r.Action == "reset")
            {
                if (!user.IsActive) throw new ApiError(409, "inactive");
                result = ResetPasswordHandler.Reset(user, secrets, clock.GetUtcNow());
                r.Change = new("reset", "user", user.Id, new { openSessions = count }, new { openSessions = 0, replacementRequired = true });
            }
        }
        await guard.Check(ct);
        return result;
    }
}

public sealed class Lists(IStore db, ITenancy tenancy) : IRequestHandler<ListRequest, object>
{
    public Task<object> Handle(ListRequest q, CancellationToken ct)
    {
        var g = q.Grid;
        var term = g.Term;
        object result = q.Policy switch
        {
            "entry.store_types" => q.Slice(db.Query<StoreType>().Where(x => x.Status == "approved").OrderBy(x => x.Id)
                .Select(x => new { x.Id, x.NameAr, x.NameEn })),
            "store_types.manage" => StoreTypes(q),
            "tenants.manage" => tenancy.Tenants(q),
            "roles.view" when q.Id == null => q.Slice(db.Query<Permission>().Where(x => x.Audience == "shop" && (term == "" || x.Code.ToLower().Contains(term) || x.NameAr!.Contains(term) || x.NameEn!.ToLower().Contains(term))).OrderBy(x => x.Code)
                .Select(x => new { x.Id, x.Code, x.NameAr, x.NameEn, x.Module, x.IsSensitive })),
            "roles.view" => Roles(q),
            "pages.manage" => Pages(q),
            "users.view" when q.RoleOptions => Roles(q),
            "users.view" => Users(q),
            _ => throw new ApiError(403, "unmapped")
        };
        return Task.FromResult(result);
    }
    private object StoreTypes(ListRequest q)
    {
        var g = q.Grid;
        var term = g.Term;
        var rows = db.Query<StoreType>();
        if (term != "") rows = rows.Where(x => x.NameAr!.Contains(term) || x.NameEn!.ToLower().Contains(term));
        if (g.Status != null) rows = rows.Where(x => x.Status == g.Status);
        var ordered = g.Sort == null ? rows.OrderBy(x => x.Id)
            : g.Order(rows, "name", x => g.English ? x.NameEn ?? x.NameAr : x.NameAr ?? x.NameEn, x => x.Id);
        return q.Slice(ordered.Select(x => new { x.Id, x.NameAr, x.NameEn, x.Status, x.ProposedByTenantId }));
    }

    private object Pages(ListRequest q)
    {
        var g = q.Grid;
        var term = g.Term;
        var rows = db.Query<Page>();
        if (term != "") rows = rows.Where(x => x.Route.ToLower().Contains(term) || x.TitleAr.Contains(term) || x.TitleEn.ToLower().Contains(term));
        if (g.ParentId != null) rows = rows.Where(x => x.ParentId == g.ParentId);
        var ordered = g.Sort == null ? rows.OrderBy(x => x.SortOrder).ThenBy(x => x.Route)
            : g.Order(rows, "title", x => g.English ? x.TitleEn : x.TitleAr, x => x.Id);
        var page = q.Slice(ordered.Select(x => new PageDto(x.Id, x.ParentId, x.Route, x.TitleAr, x.TitleEn, x.Icon, x.SortOrder, x.RequiredPermissionId, x.IsActive)));
        var ids = page.Items.Select(x => x.ParentId).ToArray();
        var labels = db.Query<Page>().Where(p => ids.Contains(p.Id)).ToDictionary(p => p.Id, p => new { p.TitleAr, p.TitleEn });
        return new { page.Page, page.PageSize, page.Total, items = page.Items.Select(p => new {
            p.Id, p.Route, p.TitleAr, p.TitleEn, p.ParentId, p.Icon, p.SortOrder, p.RequiredPermissionId, p.IsActive,
            parent = p.ParentId.HasValue ? labels.GetValueOrDefault(p.ParentId.Value) : null }) };
    }

    private object Roles(ListRequest q)
    {
        var g = q.Grid;
        var term = g.Term;
        var source = db.Query<Role>();
        if (term != "") source = source.Where(x => x.NameAr!.Contains(term) || x.NameEn!.ToLower().Contains(term));
        if (!q.RoleOptions && g.PermissionId != null)
        {
            var assigned = db.Query<RolePermission>().Where(p => p.PermissionId == g.PermissionId).Select(p => p.RoleId);
            source = source.Where(x => assigned.Contains(x.Id));
        }
        var ordered = g.Sort == null ? source.OrderBy(x => x.Id)
            : g.Order(source, "name", x => g.English ? x.NameEn ?? x.NameAr : x.NameAr ?? x.NameEn, x => x.Id);
        if (q.RoleOptions) return q.Slice(ordered.Select(x => new { x.Id, x.NameAr, x.NameEn }));
        var roles = q.Slice(ordered.Select(x => new { x.Id, x.NameAr, x.NameEn, x.SystemKey }));
        var ids = roles.Items.Select(x => x.Id).ToArray();
        var grants = (from rp in db.Query<RolePermission>()
                      join p in db.Query<Permission>() on rp.PermissionId equals p.Id
                      where ids.Contains(rp.RoleId)
                      select new { rp.RoleId, p.Code, rp.Scope, rp.LimitValue }).ToLookup(g => g.RoleId);
        return new { roles.Page, roles.PageSize, roles.Total, items = roles.Items.Select(x => new { x.Id, x.NameAr, x.NameEn, x.SystemKey, grants = grants[x.Id] }) };
    }
    private object Users(ListRequest q)
    {
        var g = q.Grid;
        var term = g.Term;
        var source = db.Query<AppUser>();
        if (term != "") source = source.Where(x => x.UserName.ToLower().Contains(term) || x.FullName!.ToLower().Contains(term));
        if (g.IsActive != null) source = source.Where(x => x.IsActive == g.IsActive);
        if (g.RoleId != null)
        {
            var members = db.Query<UserRole>().Where(r => r.RoleId == g.RoleId).Select(r => r.UserId);
            source = source.Where(x => members.Contains(x.Id));
        }
        var query = g.Order(source, "userName", x => x.UserName, x => x.Id)
            .Select(x => new { x.Id, x.UserName, x.FullName, x.Language, x.Email, x.Phone, x.IsActive });
        if (q.Id == null)
        {
            var page = q.Slice(query);
            var ids = page.Items.Select(x => x.Id).ToArray();
            var memberships = (from m in db.Query<UserRole>() join role in db.Query<Role>() on m.RoleId equals role.Id
                where ids.Contains(m.UserId) select new { m.UserId, role.Id, role.NameAr, role.NameEn }).ToLookup(x => x.UserId);
            return new { page.Total, page.Page, page.PageSize, items = page.Items.Select(x => new {
                x.Id, x.UserName, x.FullName, x.Language, x.Email, x.Phone, x.IsActive, roles = memberships[x.Id] }) };
        }
        var user = query.SingleOrDefault(x => x.Id == q.Id) ?? throw new ApiError(404, "missing");
        var roleIds = db.Query<UserRole>().Where(x => x.UserId == q.Id).Select(x => x.RoleId).ToArray();
        var roles = db.Query<Role>().Select(x => new { x.Id, x.NameAr, x.NameEn }).ToArray();
        return new { user, roleIds, roles };
    }
}
