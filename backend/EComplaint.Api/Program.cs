using System.Security.Claims;
using System.Text;
using EComplaint.Api.Repositories;
using EComplaint.Api.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;

var builder = WebApplication.CreateBuilder(args);

// Map the conventional environment variable to the configuration key used for Clerk Backend API lookups.
var clerkSecretFromEnvironment = Environment.GetEnvironmentVariable("CLERK_SECRET_KEY");
if (string.IsNullOrWhiteSpace(builder.Configuration["Clerk:SecretKey"]) &&
    !string.IsNullOrWhiteSpace(clerkSecretFromEnvironment))
{
    builder.Configuration["Clerk:SecretKey"] = clerkSecretFromEnvironment;
}

builder.Services.AddControllers();
builder.Services.AddSingleton<DatabaseConnectionFactory>();
builder.Services.AddScoped<IHistoryAndAnalyticsService, HistoryAndAnalyticsService>();
builder.Services.AddHttpClient<ClerkDirectoryService>();
builder.Services.AddScoped<UserAccountService>();
builder.Services.AddScoped<ComplaintService>();
builder.Services.AddScoped<MukhbirFirService>();
builder.Services.AddScoped<CaseScheduleService>();
builder.Services.AddScoped<ReminderService>();
builder.Services.AddScoped<NotificationService>();
builder.Services.AddHostedService<ReminderBackgroundService>();

// Clerk session-token validation (RS256 JWTs issued by the Clerk instance).
var clerkIssuer = builder.Configuration["Clerk:Issuer"]?.Trim().TrimEnd('/');
if (string.IsNullOrWhiteSpace(clerkIssuer))
{
    throw new InvalidOperationException("Configuration value 'Clerk:Issuer' is required.");
}

builder.Services
    .AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.Authority = clerkIssuer;
        options.MetadataAddress = $"{clerkIssuer}/.well-known/openid-configuration";
        options.RequireHttpsMetadata = true;
        options.MapInboundClaims = false;
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = clerkIssuer,
            ValidateAudience = false,
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromMinutes(1),
            NameClaimType = "sub",
            RoleClaimType = "role"
        };
        options.Events = new JwtBearerEvents
        {
            OnTokenValidated = context =>
            {
                // Clerk may send `sub` as the user id; expose a consistent NameIdentifier claim as well.
                if (context.Principal?.Identity is ClaimsIdentity identity &&
                    identity.FindFirst(ClaimTypes.NameIdentifier) is null)
                {
                    var subject = identity.FindFirst("sub")?.Value;
                    if (!string.IsNullOrWhiteSpace(subject))
                    {
                        identity.AddClaim(new Claim(ClaimTypes.NameIdentifier, subject));
                    }
                }

                return Task.CompletedTask;
            },
            OnAuthenticationFailed = context =>
            {
                context.HttpContext.RequestServices
                    .GetRequiredService<ILoggerFactory>()
                    .CreateLogger("JwtBearer")
                    .LogWarning(context.Exception, "Clerk token validation failed.");
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();

var allowedOrigins = builder.Configuration
    .GetSection("Cors:AllowedOrigins")
    .Get<string[]>()
    ?? new[] { "http://localhost:3000", "http://127.0.0.1:3000" };

builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(allowedOrigins)
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

builder.Services.AddOpenApi();

var app = builder.Build();

// Test database connection on startup
try
{
    using var scope = app.Services.CreateScope();
    var dbFactory = scope.ServiceProvider.GetRequiredService<DatabaseConnectionFactory>();
    await dbFactory.TestConnectionAsync();
    Console.WriteLine("[DATABASE] Connected to EComplaintMukhbirDb successfully.");
}
catch (Exception ex)
{
    Console.WriteLine($"[DATABASE] Connection failed: {ex.Message}");
}

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("Frontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
