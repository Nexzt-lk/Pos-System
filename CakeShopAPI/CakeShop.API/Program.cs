using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Infrastructure.Data;
using CakeShop.Infrastructure.Repositories;
using CakeShop.Infrastructure.Services;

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
app.Use(async (context, next) => {
    var origin = context.Request.Headers.Origin.ToString();
    if (context.Request.Method != "GET" && context.Request.Method != "HEAD" && origin.Length > 0 && origin != "http://localhost:5173" && origin != "http://127.0.0.1:5173" && origin != $"{context.Request.Scheme}://{context.Request.Host}") {
        context.Response.StatusCode = 403; return;
    }
    await next();
});
app.UseCors("ElectronLocal");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

// Fixed local port so Electron always knows where to find the API.
app.Run("http://127.0.0.1:5292");