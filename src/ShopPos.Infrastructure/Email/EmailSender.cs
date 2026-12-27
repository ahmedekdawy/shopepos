using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System.Net;
using System.Net.Mail;
using System.Text;

namespace ShopPos.Infrastructure;

/// <summary>Email:Provider is "Smtp" or "Log". Log only works in Development
/// and writes the activation link to the log for local testing. Any missing
/// configuration returns false instead of failing registration.</summary>
public sealed class EmailSender(IConfiguration config, IHostEnvironment environment,
    ILogger<EmailSender> logger) : IEmailSender
{
    public async Task<bool> SendActivationAsync(string email, string token, CancellationToken ct)
    {
        var provider = config["Email:Provider"];
        var baseUrl = config["Email:PublicBaseUrl"]?.TrimEnd('/');
        if (string.Equals(provider, "Log", StringComparison.OrdinalIgnoreCase))
        {
            if (!environment.IsDevelopment())
            {
                logger.LogWarning("Email provider Log is only allowed in Development; activation email not sent");
                return false;
            }
            logger.LogInformation("Activation link for {Email}: {Link}", email,
                $"{baseUrl ?? "http://localhost:4200"}/activate?token={Uri.EscapeDataString(token)}");
            return true;
        }
        if (!string.Equals(provider, "Smtp", StringComparison.OrdinalIgnoreCase)) return false;
        var host = config["Email:Host"];
        var from = config["Email:FromAddress"] ?? config["Email:From"];
        if (string.IsNullOrWhiteSpace(host) || string.IsNullOrWhiteSpace(from) || string.IsNullOrWhiteSpace(baseUrl))
        {
            logger.LogWarning("Email SMTP configuration incomplete; activation email not sent");
            return false;
        }
        var link = $"{baseUrl}/activate?token={Uri.EscapeDataString(token)}";
        using var message = new MailMessage(new MailAddress(from, config["Email:FromDisplayName"] ?? "Shop POS"), new MailAddress(email))
        {
            Subject = "تفعيل حساب المحل / Activate your shop account",
            BodyEncoding = Encoding.UTF8,
            SubjectEncoding = Encoding.UTF8,
            Body = $"""
                مرحبًا،
                شكرًا لتسجيل محلك. اضغط الرابط التالي لتفعيل الحساب:
                {link}
                الرابط صالح لمدة ٢٤ ساعة ويستخدم مرة واحدة. إذا لم تطلب هذا الحساب، تجاهل هذه الرسالة.

                Hello,
                Thanks for registering your shop. Open this link to activate your account:
                {link}
                The link is valid for 24 hours and can be used once. If you did not request this account, ignore this email.
                """
        };
        using var client = new SmtpClient(host, int.TryParse(config["Email:Port"], out var port) ? port : 587)
        {
            EnableSsl = !bool.TryParse(config["Email:EnableSsl"], out var ssl) || ssl,
            Timeout = 10_000
        };
        if (!string.IsNullOrWhiteSpace(config["Email:UserName"]))
            client.Credentials = new NetworkCredential(config["Email:UserName"],
                config["Email:AppPassword"] ?? config["Email:Password"]);
        try
        {
            await client.SendMailAsync(message, ct);
            return true;
        }
        catch (Exception e) when (!ct.IsCancellationRequested)
        {
            logger.LogWarning(e, "Activation email could not be sent");
            return false;
        }
    }
}
