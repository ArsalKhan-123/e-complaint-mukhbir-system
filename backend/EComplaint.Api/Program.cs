using EComplaint.Api.Repositories;
using EComplaint.Api.Services;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddSingleton<DatabaseConnectionFactory>();
builder.Services.AddScoped<IHistoryAndAnalyticsService, HistoryAndAnalyticsService>();

// Learn more about configuring OpenAPI at https://aka.ms/aspnet/openapi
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

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();