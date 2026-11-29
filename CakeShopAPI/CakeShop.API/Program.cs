using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Infrastructure.Data;
using CakeShop.Infrastructure.Repositories;
using CakeShop.Infrastructure.Services;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// One explicit path, independent of the working directory. Desktop uses its own store.
var configuredDbPath = builder.Configuration["Database:SqlitePath"];
var dbPath = string.IsNullOrWhiteSpace(configuredDbPath)
    ? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Nexzt", "Api", "cakeshop.db")
    : Path.GetFullPath(configuredDbPath, builder.Environment.ContentRootPath);
Directory.CreateDirectory(Path.GetDirectoryName(dbPath)!);
using var databaseLease = new DatabaseLease(dbPath);
var schemaFilePath = Path.Combine(AppContext.BaseDirectory, "database", "local_schema_sqlite.sql");

// ------------------------------------------------------------
// Dependency injection — wiring Infrastructure implementations
// to Application interfaces, and registering the services.
// ------------------------------------------------------------
builder.Services.AddSingleton<ISqliteConnectionFactory>(new SqliteConnectionFactory(dbPath));
builder.Services.AddSingleton(sp => new DatabaseInitializer(
    sp.GetRequiredService<ISqliteConnectionFactory>(), schemaFilePath));

builder.Services.AddScoped<ICategoryRepository, CategoryRepository>();
builder.Services.AddScoped<IProductRepository, ProductRepository>();
builder.Services.AddScoped<IInventoryRepository, InventoryRepository>();
builder.Services.AddScoped<IInventoryWriter, InventoryWriter>();
builder.Services.AddScoped<IInventoryOperations, InventoryOperations>();
builder.Services.AddScoped<IStockMovementRepository, StockMovementRepository>();
builder.Services.AddScoped<IOrderRepository, OrderRepository>();
builder.Services.AddScoped<IExpenseRepository, ExpenseRepository>();
builder.Services.AddScoped<IUserRepository, UserRepository>();
builder.Services.AddScoped<IShopRepository, ShopRepository>();
builder.Services.AddScoped<IBackupService, BackupService>();
builder.Services.AddSingleton<IOperationalStatus, OperationalStatus>();
builder.Services.AddHttpClient("Supabase", client => client.Timeout = TimeSpan.FromMinutes(2));
builder.Services.AddScoped<ISyncService>(sp => new SupabaseSyncService(sp.GetRequiredService<IBackupService>(), sp.GetRequiredService<IConfiguration>(), sp.GetRequiredService<IHttpClientFactory>().CreateClient("Supabase"), sp.GetRequiredService<IOperationalStatus>()));
builder.Services.AddHostedService<ScheduledBackupService>();
builder.Services.AddHostedService<ScheduledSyncService>();

builder.Services.AddScoped<IProductService, ProductService>();
builder.Services.AddScoped<ICategoryService, CategoryService>();
builder.Services.AddSingleton(new BusinessTime(builder.Configuration["Shop:TimeZone"] ?? "Asia/Colombo"));
builder.Services.AddSingleton(builder.Configuration.GetSection("Sales").Get<SaleRules>() ?? new SaleRules());
builder.Services.AddScoped<ISaleUnitOfWorkFactory, SaleUnitOfWorkFactory>();
builder.Services.AddScoped<IPaymentProcessor, CashPaymentProcessor>();
builder.Services.AddScoped<IPaymentProcessor, CardPaymentProcessor>();
builder.Services.AddScoped<IPaymentProcessor, TransferPaymentProcessor>();
builder.Services.AddScoped<IOrderService, OrderService>();
builder.Services.AddScoped<IExpenseService, ExpenseService>();
builder.Services.AddScoped<IReportQueries, ReportQueries>();
builder.Services.AddScoped<IReportService, ReportService>();
builder.Services.AddScoped<IAuthSecurity, AuthSecurity>();
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IShopService, ShopService>();
builder.Services.AddScoped<ISetupService, SetupService>();
builder.Services.AddScoped<ISupplierRepository, SupplierRepository>();
builder.Services.AddScoped<ISupplierService, SupplierService>();
builder.Services.AddScoped<IAnalyticsQueries, AnalyticsQueries>();
builder.Services.AddScoped<IAnalyticsService, AnalyticsService>();
builder.Services.AddScoped<IStockQueries, StockQueries>();
builder.Services.AddScoped<IStockQueryService, StockQueryService>();
builder.Services.AddScoped<IExpenseQueries, ExpenseQueries>();
builder.Services.AddScoped<IExpenseQueryService, ExpenseQueryService>();
builder.Services.AddScoped<ICashSessionRepository, CashSessionRepository>();
builder.Services.AddScoped<ICashSessionService, CashSessionService>();
builder.Services.AddScoped<IInventoryService, InventoryService>();
CakeShop.API.Security.ApiSecurity.Register(builder.Services);
builder.Services.AddControllers(o => o.Filters.AddService<CakeShop.API.Security.ShopScopeFilter>());
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<CakeShop.API.Security.ApiExceptionHandler>();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ------------------------------------------------------------
// CORS — this API only ever serves the local Electron app, so a
// permissive local policy is fine (nothing is exposed to the internet).
// ------------------------------------------------------------
builder.Services.AddCors(options =>
{
    options.AddPolicy("ElectronLocal", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "http://127.0.0.1:5173").AllowAnyMethod().AllowAnyHeader().AllowCredentials();
    });
});

var app = builder.Build();
app.UseExceptionHandler();

// The desktop shell serves the built screens from this same origin (Frontend:Path), so the login cookie,
// CORS and the origin check need no special cases. Unset in development, where the Vite server is used.
var frontendPath = builder.Configuration["Frontend:Path"];
var frontendFiles = !string.IsNullOrWhiteSpace(frontendPath) && Directory.Exists(frontendPath)
    ? new PhysicalFileProvider(Path.GetFullPath(frontendPath)) : null;
if (frontendFiles != null)
{
    app.UseDefaultFiles(new DefaultFilesOptions { FileProvider = frontendFiles });
    app.UseStaticFiles(new StaticFileOptions { FileProvider = frontendFiles });
}

// Run the schema script on startup — safe to run every time (IF NOT EXISTS).
using (var scope = app.Services.CreateScope())
{
    var initializer = scope.ServiceProvider.GetRequiredService<DatabaseInitializer>();
    initializer.Initialize();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI(); // browse to /swagger to test endpoints without Electron
}

// Reject cross-origin session writes, including login CSRF. Non-browser clients omit Origin.
app.Use(async (context, next) =>
{
    var origin = context.Request.Headers.Origin.ToString();
    if (context.Request.Method != "GET" && context.Request.Method != "HEAD" && origin.Length > 0 && origin != "http://localhost:5173" && origin != "http://127.0.0.1:5173" && origin != $"{context.Request.Scheme}://{context.Request.Host}")
    {
        context.Response.StatusCode = 403; return;
    }
    await next();
});
app.UseCors("ElectronLocal");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
// Lets the desktop shell know the API is up. Anonymous and reveals nothing.
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" })).AllowAnonymous();
// The desktop shell starts this process with a one-time secret and uses it to stop the API cleanly, so the
// shutdown backup runs and the database is released. Without the secret the route does not exist.
var shutdownToken = builder.Configuration["Api:ShutdownToken"];
if (!string.IsNullOrEmpty(shutdownToken))
    app.MapPost("/api/shutdown", (HttpRequest request, IHostApplicationLifetime lifetime) =>
    {
        if (request.Headers["X-Shutdown-Token"] != shutdownToken) return Results.NotFound();
        lifetime.StopApplication();
        return Results.Ok();
    }).AllowAnonymous();
// Any other path that is not an API route gets the single-page app.
if (frontendFiles != null)
    app.MapFallbackToFile("/{*path:regex(^(?!api(/|$))[^.]*$)}", "index.html", new StaticFileOptions { FileProvider = frontendFiles }).AllowAnonymous();

// Fixed local port so Electron always knows where to find the API.
app.Run(builder.Configuration["Api:Url"] ?? "http://127.0.0.1:5292");
public partial class Program { }
