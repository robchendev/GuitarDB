using Backend.Extensions;
using Backend.Middleware;
using Backend.RateLimiting;
using Microsoft.Extensions.Configuration.Json;

var builder = WebApplication.CreateBuilder(args);

// Keep environment and command-line overrides ahead of the checked-in defaults.
builder.Configuration.Sources.Insert(0, new JsonConfigurationSource
{
  Path = "appsettings.RateLimiting.json",
  Optional = false,
  ReloadOnChange = false
});

builder.Services.AddApplicationServices(builder.Configuration);
builder.Services.AddIdentityServices(builder.Configuration);
builder.Services.AddApiRateLimiting();

var app = builder.Build();

app.UseMiddleware<ExceptionMiddleware>();
app.UseRouting();
app.UseCors(x => x.AllowAnyHeader().AllowAnyMethod().WithOrigins("http://localhost:5173", "https://localhost:5173")
  .WithExposedHeaders("Retry-After"));
app.UseApiRateLimiting();

if (app.Environment.IsDevelopment())
{
  app.UseSwagger();
  app.UseSwaggerUI(options =>
    {
      options.SwaggerEndpoint("/swagger/v1/swagger.json", "GuitarDB v1");
      options.RoutePrefix = string.Empty;
    });
}

app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

var initialize = app.Configuration.GetValue<bool>("InitializeDatabase");
var seedDevelopmentData = app.Configuration.GetValue<bool>("SeedDevelopmentData");
if (seedDevelopmentData && !initialize)
  throw new InvalidOperationException("SeedDevelopmentData requires InitializeDatabase.");
if (initialize)
{
  await app.InitializeDatabaseAsync(seedDevelopmentData);
  return;
}

await app.RequireInitializedDatabaseAsync();

app.Run();
