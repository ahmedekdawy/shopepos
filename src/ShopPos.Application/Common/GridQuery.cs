using System.Linq.Expressions;
using ShopPos.Domain;

namespace ShopPos.Application;

public sealed class GridQuery
{
    public string? Q { get; init; }
    public string? Sort { get; init; }
    public string? Direction { get; init; }
    public string? Status { get; init; }
    public bool? IsActive { get; init; }
    public Guid? RoleId { get; init; }
    public Guid? ParentId { get; init; }
    public Guid? PermissionId { get; init; }
    public bool English { get; private set; }
    public string Term => Q?.Trim().ToLowerInvariant() ?? "";

    public GridQuery Language(string language)
    {
        English = language.StartsWith("en", StringComparison.OrdinalIgnoreCase);
        return this;
    }

    public void Check(string field)
    {
        if (Sort != null && Sort != field || Direction is not (null or "asc" or "desc"))
            throw new ApiError(400, "sort");
    }

    public IOrderedQueryable<T> Order<T,K>(IQueryable<T> rows, string field,
        Expression<Func<T,K>> key, Expression<Func<T,Guid>> id, bool descending = false)
    {
        Check(field);
        return Direction == "desc" || Direction == null && descending
            ? rows.OrderByDescending(key).ThenByDescending(id)
            : rows.OrderBy(key).ThenBy(id);
    }

    public IQueryable<SupportTicket> Tickets(IQueryable<SupportTicket> source)
    {
        var term = Term;
        if (term.Length > 0) source = source.Where(t => t.Subject.ToLower().Contains(term));
        if (Status != null) source = source.Where(t => t.Status == Status);
        Check("subject");
        return Sort == null ? source.OrderByDescending(t => t.CreatedAt).ThenBy(t => t.Id)
            : Order(source, "subject", t => t.Subject, t => t.Id);
    }
}
