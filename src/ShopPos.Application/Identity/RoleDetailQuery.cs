using MediatR;
using ShopPos.Domain;

namespace ShopPos.Application;

public record RoleDetailQuery(Guid Id) : IRequest<object>, IOperation
{
    public string Policy => "roles.view";
}

public sealed class RoleDetailHandler(IStore db) : IRequestHandler<RoleDetailQuery,object>
{
    public Task<object> Handle(RoleDetailQuery request, CancellationToken ct)
    {
        var row = db.Query<Role>().SingleOrDefault(x => x.Id == request.Id) ?? throw new ApiError(404, "missing");
        var grants = (from rp in db.Query<RolePermission>()
                      join p in db.Query<Permission>() on rp.PermissionId equals p.Id
                      where rp.RoleId == row.Id
                      select new GrantInput(p.Code, rp.Scope, rp.LimitValue, p.Code == "sales.discount" && rp.LimitValue == null)).ToArray();
        return Task.FromResult<object>(new { row.Id, row.NameAr, row.NameEn, row.SystemKey, grants });
    }
}
