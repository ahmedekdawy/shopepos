namespace ShopPos.Domain;

public interface IShopRow { Guid TenantId { get; } }
public abstract class Row { public Guid Id { get; init; } = Guid.NewGuid(); }
public abstract class ShopRow : Row, IShopRow { public required Guid TenantId { get; init; } }
public abstract class Named : Row
{
    public required string NameAr { get; set; }
    public required string NameEn { get; set; }
}
public abstract class LocalizedName : Row
{
    public string? NameAr { get; set => field = Clean(value); }
    public string? NameEn { get; set => field = Clean(value); }
    private static string? Clean(string? name) => string.IsNullOrWhiteSpace(name) ? null : name.Trim();
}
public sealed class StoreType : LocalizedName
{
    public Guid? ProposedByTenantId { get; init; }
    public string Status { get; set; } = "pending";
}
public sealed class Tenant : LocalizedName
{
    public required string Slug { get; init; }
    public required Guid StoreTypeId { get; set; }
    public required Guid ApplicantUserId { get; init; }
    // New registrations wait for email activation. "pending"/"rejected" remain
    // only for rows created before email activation replaced admin review.
    public string Status { get; private set; } = "pending_email";
    public string? RejectionReason { get; private set; }
    public string? ActivationTokenHash { get; private set; }
    public DateTimeOffset? ActivationExpiresAt { get; private set; }
    public DateTimeOffset? ActivatedAt { get; private set; }
    public string? DescriptionAr { get; set; }
    public string? DescriptionEn { get; set; }
    public string? Address { get; set; }
    public required string Mobile { get; set; }
    public string? WhatsappNumber { get; set; }
    public decimal? Latitude { get; private set; }
    public decimal? Longitude { get; private set; }
    public bool PublishProfile { get; set; }
    public bool ShareItemsToLanding { get; set; }
    public string[] PublishedFields { get; set; } = [];
    public Guid? LogoFileId { get; set; }

    public void Locate(decimal? latitude, decimal? longitude)
    {
        if (latitude.HasValue != longitude.HasValue || latitude is < -90 or > 90 || longitude is < -180 or > 180)
            throw new ArgumentException("coordinates");
        (Latitude, Longitude) = (latitude, longitude);
    }

    public bool AwaitingActivation => Status is "pending_email" or "pending";

    public void IssueActivation(string tokenHash, DateTimeOffset expiresAt)
    {
        if (!AwaitingActivation) throw new InvalidOperationException("activated");
        (ActivationTokenHash, ActivationExpiresAt) = (tokenHash, expiresAt);
    }

    public void Activate(DateTimeOffset now)
    {
        if (!AwaitingActivation) throw new InvalidOperationException("activated");
        Status = "active";
        RejectionReason = null;
        ActivationTokenHash = null;
        ActivationExpiresAt = null;
        ActivatedAt = now;
    }
}
public sealed class Branch : Named, IShopRow
{
    public required Guid TenantId { get; init; }
    public bool IsActive { get; set; } = true;
}
public sealed class Setting : ShopRow
{
    public required string Key { get; init; }
    public required string Value { get; set; }
}
public sealed class PlatformSetting : Row
{
    public required string Key { get; init; }
    public required string Value { get; set; }
}
