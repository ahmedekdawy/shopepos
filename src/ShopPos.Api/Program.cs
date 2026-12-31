using ShopPos.Api;
using FluentValidation;

using ShopPos.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
var services = builder.Services;
services.AddControllers();
services.AddOpenApi();
services.AddSingleton(TimeProvider.System);
services.AddScoped<RequestContext>();
services.AddScoped<ICurrentUser>(sp => sp.GetRequiredService<RequestContext>());
services.AddSingleton(sp => ShopPosDbContext.Options(builder.Configuration.GetConnectionString("ShopPos")));
services.AddScoped<ShopPosDbContext>();
services.AddScoped<IStore>(sp => sp.GetRequiredService<ShopPosDbContext>());
services.AddValidatorsFromAssemblyContaining<IOperation>();
services.AddMediatR(cfg =>
{
    cfg.RegisterServicesFromAssemblyContaining<IOperation>();
    cfg.AddOpenBehavior(typeof(RequestPipeline<,>));
});
var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? [];
services.AddCors(o => o.AddDefaultPolicy(policy => policy.WithOrigins(origins)
    .AllowCredentials().AllowAnyMethod().AllowAnyHeader()));
services.AddScoped<ICredentials, CredentialService>();
services.AddScoped<LiveAuthorization>();
services.AddScoped<INotificationSender, NotificationHandlers>();
services.AddHostedService<PushWorker>();
services.AddScoped<ISupportAccess, SupportAccess>();
services.AddSingleton<IImages, Images>();
services.AddSingleton<IStaging, LocalFileStorage>();
services.AddSingleton<IFileStorage>(sp => (sp.GetRequiredService<IConfiguration>()["Storage:Provider"] ?? "Local") == "Local"
    ? new LocalFileStorage(sp.GetRequiredService<IConfiguration>()) : throw new ApiError(503, "provider_unavailable"));
services.AddHostedService<UploadWorker>();
services.AddScoped<ITenancy, TenantService>();
services.AddScoped<IEmailSender, EmailSender>();
services.AddScoped<IAdminMutationGuard, AdminMutationGuard>();
services.AddAuthentication("Bearer").AddJwtBearer();
services.AddOptions<Microsoft.AspNetCore.Authentication.JwtBearer.JwtBearerOptions>("Bearer")
    .Configure<IConfiguration, TimeProvider>((o, config, clock) =>
    {
        o.MapInboundClaims = false;
        o.IncludeErrorDetails = false;
        o.Events.OnMessageReceived = ctx =>
        {
            if (ctx.HttpContext.GetEndpoint()?.Metadata.GetMetadata<IAllowAnonymous>() != null) ctx.NoResult();
            return Task.CompletedTask;
        };
        o.TokenValidationParameters = new()
        {
            ValidateAudience = true,
            ValidAudience = config["Jwt:Audience"],
            ValidateIssuer = true,
            ValidIssuer = config["Jwt:Issuer"],
            ValidateIssuerSigningKey = true,
            IssuerSigningKeyResolver = (_, _, _, _) => [CredentialService.Key(config)],
            ValidAlgorithms = ["HS256"],
            ValidateLifetime = true,
            ClockSkew = TimeSpan.Zero,
            LifetimeValidator = (start, end, _, _) => start <= clock.GetUtcNow().UtcDateTime && end > clock.GetUtcNow().UtcDateTime
        };
        o.Events.OnTokenValidated = async ctx =>
        {
            var live = ctx.HttpContext.RequestServices.GetRequiredService<LiveAuthorization>();
            if (!await live.Validate(ctx.Principal!, ctx.HttpContext.RequestAborted)) ctx.Fail("revoked");
        };
    });
services.AddAuthorization(options =>
{
    options.DefaultPolicy = options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAssertion(_ => false).Build();
    options.AddPolicy("live", policy => policy.RequireAuthenticatedUser());
});

var app = builder.Build();
app.UseHttpsRedirection();
app.UseCors();
app.UseMiddleware<ApiErrorMiddleware>();
app.UseAuthentication();
app.UseAuthorization();
if (app.Environment.IsDevelopment()) app.MapOpenApi().AllowAnonymous();
app.MapControllers();
if (app.Configuration["Bootstrap:UserName"] is { Length: > 0 } name &&
    app.Configuration["Bootstrap:Password"] is { Length: > 0 } password)
{
    var id = Guid.Parse(app.Configuration["Bootstrap:Id"] ?? throw new InvalidOperationException("Bootstrap ID required"));
    await using var scope = app.Services.CreateAsyncScope();
    var provider = scope.ServiceProvider;
    provider.GetRequiredService<RequestContext>().Authenticate(null, id, []);
    var db = provider.GetRequiredService<ShopPosDbContext>();
    await using var tx = await db.Database.BeginTransactionAsync();
    await ShopSeeder.Bootstrap(db, id, name, password);
    await tx.CommitAsync();
}
app.Run();

public partial class Program;
