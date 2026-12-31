using MediatR;
using ShopPos.Domain;

namespace ShopPos.Application;

public record PageDetailQuery(Guid Id) : IRequest<object>, IOperation
{
    public string Policy => "pages.manage";
}

public sealed class PageDetailHandler(IStore db) : IRequestHandler<PageDetailQuery,object>
{
    public Task<object> Handle(PageDetailQuery request, CancellationToken ct)
    {
        var row = db.Query<Page>().SingleOrDefault(x => x.Id == request.Id) ?? throw new ApiError(404, "missing");
        return Task.FromResult<object>(new PageDto(row.Id, row.ParentId, row.Route, row.TitleAr, row.TitleEn,
            row.Icon, row.SortOrder, row.RequiredPermissionId, row.IsActive));
    }
}
