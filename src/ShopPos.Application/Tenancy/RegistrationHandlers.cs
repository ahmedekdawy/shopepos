using MediatR;
using ShopPos.Domain;
using FluentValidation;

namespace ShopPos.Application;

public record Names(string NameAr, string NameEn);
public record ProposedTypeNames(string? NameAr, string? NameEn);
public record Applicant(string? FullName, string UserName, string Password, string? Email);
public record Registration(string? NameAr, string? NameEn, string Slug, string Mobile, Applicant Applicant,
    Guid? StoreTypeId, ProposedTypeNames? ProposedType, string? WhatsappNumber) : ICommand, IRequest<object>
{
    public string Policy => "entry.register";

    public Registration WithNameDefaults()
    {
        static string? Or(string? value, string? fallback) =>
            string.IsNullOrWhiteSpace(value) ? fallback : value;

        return this with
        {
            NameAr = Or(NameAr, NameEn),
            NameEn = Or(NameEn, NameAr),
            Applicant = Applicant with { FullName = Or(Applicant.FullName, Applicant.UserName) },
            ProposedType = ProposedType is { } type
                ? new(Or(type.NameAr, type.NameEn), Or(type.NameEn, type.NameAr))
                : null
        };
    }
}
public sealed class RegistrationValidator : AbstractValidator<Registration>
{
    public RegistrationValidator()
    {
        RuleFor(x => x.NameAr).NotEmpty().When(x => string.IsNullOrWhiteSpace(x.NameEn));
        RuleFor(x => x.ProposedType).Must(names => names == null ||
            !string.IsNullOrWhiteSpace(names.NameAr) || !string.IsNullOrWhiteSpace(names.NameEn));
        RuleFor(x => x.Mobile).NotEmpty();
        RuleFor(x => x.Slug).NotEmpty().Matches("^[a-z0-9]+(-[a-z0-9]+)*$");
        RuleFor(x => x.Applicant.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Applicant.UserName).NotEmpty();
        RuleFor(x => x.Applicant.Password).Must(LoginRules.ValidPassword);
        RuleFor(x => x.StoreTypeId).Must((r, id) => id.HasValue != (r.ProposedType != null));
    }
}
public record StatusCheck(string Name, string Password) : IRequest<object?>, ICommand
{
    public string Policy => "credential.application_status";
}
public record ActivateTenant(string Token) : IRequest<object>, ICommand
{
    public string Policy => "entry.register";
}
public sealed class ActivateTenantValidator : AbstractValidator<ActivateTenant>
{
    public ActivateTenantValidator() => RuleFor(x => x.Token).NotEmpty().MaximumLength(200);
}
public record ResendActivation(string Name, string Password) : IRequest<object?>, ICommand
{
    public string Policy => "credential.application_status";
}
public record DeleteTenant(Guid Id, string? ConfirmSlug) : IRequest, ICommand
{
    public string Policy => "tenants.manage";
}
public sealed class DeleteTenantValidator : AbstractValidator<DeleteTenant>
{
    public DeleteTenantValidator() => RuleFor(x => x.ConfirmSlug).NotEmpty().MaximumLength(200);
}
public record TypeChange(string Policy, Guid? Id, string? NameAr, string? NameEn, string? Status) : IRequest<Guid>, ICommand;
public record ListRequest(string Policy, int Page = 1, int PageSize = 50, Guid? Id = null, GridQuery? Criteria = null, bool RoleOptions = false) : IRequest<object>, IOperation
{
    public GridQuery Grid { get; } = Criteria ?? new();
    public Paged<T> Slice<T>(IQueryable<T> source)
    {
        if (Page is < 1 or > 1000000 || PageSize is < 1 or > 200) throw new ApiError(400, "page");
        return new(source.Skip((Page - 1) * PageSize).Take(PageSize).ToArray(), Page, PageSize, source.Count());
    }
}
public interface ITenancy
{
    Task Register(Tenant shop, AppUser user, StoreType? proposed, CancellationToken ct);
    /// <summary>Activates the tenant holding this token hash. Returns false for
    /// an unknown, expired, or already-used token.</summary>
    Task<bool> Activate(string tokenHash, DateTimeOffset now, CancellationToken ct);
    /// <summary>Permanently deletes the tenant and all its data. Platform
    /// principal only; confirmSlug must match the tenant slug exactly.</summary>
    Task Delete(Guid id, string confirmSlug, DateTimeOffset now, CancellationToken ct);
    object Tenants(ListRequest query);
}
public sealed class RegistrationHandlers(RequestContext current, IStore db, ICredentials credentials, ITenancy tenancy,
    IEmailSender email, TimeProvider clock)
    : IRequestHandler<Registration, object>, IRequestHandler<StatusCheck, object?>,
      IRequestHandler<ActivateTenant, object>, IRequestHandler<ResendActivation, object?>,
      IRequestHandler<DeleteTenant>, IRequestHandler<TypeChange, Guid>
{
    private string IssueToken(Tenant tenant)
    {
        var token = credentials.Secret();
        tenant.IssueActivation(credentials.Hash(token), clock.GetUtcNow().AddHours(24));
        return token;
    }

    private async Task<bool> Send(string? address, string token, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(address)) return false;
        try { return await email.SendActivationAsync(address, token, ct); }
        catch (Exception) when (!ct.IsCancellationRequested) { return false; }
    }

    public async Task<object> Handle(Registration r, CancellationToken ct)
    {
        r = r.WithNameDefaults();
        var id = Guid.NewGuid();
        var proposed = r.ProposedType is { } names ? new StoreType { NameAr = names.NameAr, NameEn = names.NameEn, ProposedByTenantId = id } : null;
        if (proposed == null && !db.Query<StoreType>().Any(x => x.Id == r.StoreTypeId && x.Status == "approved"))
            throw new ApiError(404, "missing");
        var a = r.Applicant;
        var user = new AppUser { TenantId = id, UserName = a.UserName, FullName = a.FullName, Email = a.Email, PasswordHash = "" };
        user.PasswordHash = credentials.HashPassword(user, a.Password);
        var tenant = new Tenant
        {
            Id = id,
            NameAr = r.NameAr,
            NameEn = r.NameEn,
            Slug = r.Slug,
            Mobile = r.Mobile,
            WhatsappNumber = r.WhatsappNumber,
            ApplicantUserId = user.Id,
            StoreTypeId = proposed?.Id ?? r.StoreTypeId!.Value
        };
        var token = IssueToken(tenant);
        await tenancy.Register(tenant, user, proposed, ct);
        var emailSent = await Send(user.Email, token, ct);
        return new { id, tenant.Status, emailSent };
    }

    private async Task<(AppUser User, Tenant Tenant)?> Applicant(string policy, string name, string password, CancellationToken ct)
    {
        var user = await credentials.LockAccount(new(policy, name), ct);
        var now = clock.GetUtcNow();
        if (user == null || LoginRules.Locked(user, now)) return null;
        var tenant = db.Query<Tenant>().SingleOrDefault(x => x.ApplicantUserId == user.Id);
        if (tenant == null || user.MustChangePassword || (tenant.Status == "active" && !user.IsActive)) return null;
        if (!credentials.Verify(user, password)) { LoginRules.Fail(user, now); return null; }
        user.FailedLoginCount = 0;
        return (user, tenant);
    }

    public async Task<object?> Handle(StatusCheck r, CancellationToken ct) =>
        await Applicant(r.Policy, r.Name, r.Password, ct) is { } found
            ? new { found.Tenant.Status, found.Tenant.RejectionReason }
            : null;

    public async Task<object> Handle(ActivateTenant r, CancellationToken ct)
    {
        if (!await tenancy.Activate(credentials.Hash(r.Token.Trim()), clock.GetUtcNow(), ct))
            throw new ApiError(400, "activation");
        return new { status = "active" };
    }

    public async Task<object?> Handle(ResendActivation r, CancellationToken ct)
    {
        if (await Applicant(r.Policy, r.Name, r.Password, ct) is not { } found) return null;
        var (user, tenant) = found;
        if (!tenant.AwaitingActivation) return new { tenant.Status, emailSent = false };
        var token = IssueToken(tenant);
        await db.SaveChangesAsync(ct);
        return new { tenant.Status, emailSent = await Send(user.Email, token, ct) };
    }

    public Task Handle(DeleteTenant r, CancellationToken ct) =>
        tenancy.Delete(r.Id, r.ConfirmSlug!.Trim(), clock.GetUtcNow(), ct);

    public Task<Guid> Handle(TypeChange r, CancellationToken ct)
    {
        var proposal = r.Policy == "store_types.propose";
        var type = r.Id.HasValue ? db.Query<StoreType>().SingleOrDefault(x => x.Id == r.Id) ?? throw new ApiError(404, "missing")
            : new StoreType { NameAr = r.NameAr ?? "", NameEn = r.NameEn ?? "", ProposedByTenantId = proposal ? current.TenantId : null };
        type.NameAr = r.NameAr ?? type.NameAr;
        type.NameEn = r.NameEn ?? type.NameEn;
        type.Status = proposal ? "pending" : r.Status ?? (r.Id.HasValue ? type.Status : "approved");
        if (type.Status is not ("approved" or "pending" or "rejected")) throw new ApiError(400, "status");
        if (!r.Id.HasValue) db.AddRow(type);
        return Task.FromResult(type.Id);
    }
}
