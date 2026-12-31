using System.Diagnostics;
using FluentValidation;
using Microsoft.EntityFrameworkCore;

namespace ShopPos.Api;

public sealed class ApiErrorMiddleware(
    RequestDelegate next,
    IHostEnvironment environment,
    ILogger<ApiErrorMiddleware> logger)
{
    public async Task InvokeAsync(HttpContext ctx)
    {
        ctx.Response.Headers.CacheControl = "no-store";
        try
        {
            await next(ctx);
            if (!ctx.Response.HasStarted && ctx.Response.StatusCode >= 400)
                await Problem(ctx, ctx.Response.StatusCode, "http_" + ctx.Response.StatusCode);
        }
        catch (Exception ex) when (!ctx.Response.HasStarted && !ctx.RequestAborted.IsCancellationRequested)
        {
            var (status, code) = ex switch
            {
                ApiError e => (e.Status, e.Code),
                ValidationException or ArgumentException => (400, "validation"),
                UnauthorizedAccessException => (403, "forbidden"),
                DbUpdateConcurrencyException => (409, "conflict"),
                DbUpdateException { InnerException: Npgsql.PostgresException { SqlState: "23505" } } => (409, "duplicate"),
                Npgsql.NpgsqlException or TimeoutException => (503, "authority_unavailable"),
                _ => (500, "internal")
            };
            var traceId = TraceId(ctx);
            logger.Log(status >= 500 ? LogLevel.Error : LogLevel.Warning,
                "Request failed with {Code} ({TraceId}) {ExceptionType} {StackTrace}",
                code, traceId, ex.GetType().FullName, status >= 500 ? ex.StackTrace : null);
            ctx.Response.Clear();
            ctx.Response.Headers.CacheControl = "no-store";
            await Problem(ctx, status, code, ex);
        }
    }

    private static string TraceId(HttpContext ctx) =>
        Activity.Current?.TraceId.ToString() ?? ctx.TraceIdentifier;

    private Task Problem(HttpContext ctx, int status, string code, Exception? exception = null)
    {
        var en = ctx.Request.Headers.AcceptLanguage.ToString().StartsWith("en", StringComparison.OrdinalIgnoreCase);
        var title = status switch
        {
            400 => en ? "Check the supplied fields." : "تحقق من البيانات المدخلة.",
            401 => en ? "Sign in again." : "سجل الدخول مرة أخرى.",
            403 => en ? "Access denied." : "غير مسموح بالدخول.",
            404 => en ? "Not found." : "غير موجود.",
            409 => en ? "Conflicting change." : "تعارض في التغييرات.",
            _ => en ? "Request failed." : "تعذر تنفيذ الطلب."
        };
        var extensions = new Dictionary<string, object?>
        {
            ["code"] = code,
            ["traceId"] = TraceId(ctx),
            ["errors"] = (exception as ValidationException)?.Errors.Select(x => x.PropertyName)
                .Distinct().ToDictionary(x => x, _ => new[] { title })
        };

        if (environment.IsDevelopment() && exception is not null)
        {
            extensions["internalMessage"] = exception.Message;
            extensions["stackTrace"] = exception.StackTrace;
        }

        return Results.Problem(statusCode: status, title: title, extensions: extensions).ExecuteAsync(ctx);
    }
}
