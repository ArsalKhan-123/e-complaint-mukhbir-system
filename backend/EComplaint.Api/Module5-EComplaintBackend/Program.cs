
using EComplaintBackend.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();

builder.Services.AddOpenApi();

builder.Services.AddSingleton<CaseScheduleService>();
builder.Services.AddSingleton<ReminderService>();
builder.Services.AddSingleton<NotificationService>();

builder.Services.AddHostedService<ReminderBackgroundService>();

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseHttpsRedirection();

app.MapControllers();

app.Run();
