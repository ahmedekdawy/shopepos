namespace ShopPos.Application;

/// <summary>Sends the tenant activation link. Returns false when email is not
/// configured or sending fails; registration still succeeds and the applicant
/// can resend later.</summary>
public interface IEmailSender
{
    Task<bool> SendActivationAsync(string email, string token, CancellationToken ct);
}
