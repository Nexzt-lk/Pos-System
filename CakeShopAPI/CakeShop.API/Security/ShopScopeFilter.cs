using System.Security.Claims;
using CakeShop.Application.DTOs;
using CakeShop.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
namespace CakeShop.API.Security;
public class ShopScopeFilter : IAsyncActionFilter
{
 readonly ISqliteConnectionFactory factory;
 public ShopScopeFilter(ISqliteConnectionFactory factory) => this.factory = factory;
 public async Task OnActionExecutionAsync(ActionExecutingContext c, ActionExecutionDelegate next)
 {
  var controller = c.RouteData.Values["controller"]?.ToString();
  var action = c.RouteData.Values["action"]?.ToString();
  if (controller == "Auth" && (action == "Login" || action == "VerifyPin")) { await next(); return; }
  var p = c.HttpContext.User; var shop = p.FindFirstValue("shop");
  if (p.Identity?.IsAuthenticated != true) { c.Result = new UnauthorizedResult(); return; }
  if (string.IsNullOrEmpty(shop)) { c.Result = new ForbidResult(); return; }
  bool owner = p.IsInRole("owner"), manager = owner || p.IsInRole("manager");
  bool write = c.HttpContext.Request.Method != "GET";
  if (((controller is "Backup" or "Sync" || controller is "Categories" or "Suppliers" && write) && !owner) || ((controller is "Reports" or "Expenses" or "Suppliers" || controller == "Inventory" && action != "GetLowStock" || controller == "Auth" && action != "Logout" || controller is "Products" or "Shops" && write) && !manager)) { c.Result = new ForbidResult(); return; }
  if (controller == "CashSessions" && action is "GetByDate" or "GetRecent" && !manager) { c.Result = new ForbidResult(); return; }
  if (controller == "Auth" && action is "GetUsers" or "CreateUser" or "DeleteUser" && !owner) { c.Result = new ForbidResult(); return; }
  using var conn = factory.CreateConnection();
  bool Belongs(string table, string id, string column = "id") {
   using var cmd = conn.CreateCommand(); cmd.CommandText = $"SELECT COUNT(*) FROM {table} WHERE {column}=$id AND shop_id=$shop";
   cmd.Parameters.AddWithValue("$id", id); cmd.Parameters.AddWithValue("$shop",shop); return Convert.ToInt32(cmd.ExecuteScalar()) == 1;
  }
  if (c.ActionArguments.TryGetValue("shopId",out var requested) && requested != null && requested.ToString() != shop) { c.Result = new ForbidResult(); return; }
  if (c.ActionArguments.ContainsKey("shopId")) c.ActionArguments["shopId"] = shop;
  if (c.ActionArguments.TryGetValue("id",out var id) && controller is "Products" or "Orders" or "Expenses" or "Suppliers" && !Belongs(controller.ToLowerInvariant(), id!.ToString()!)) { c.Result = new NotFoundResult(); return; }
  if (c.ActionArguments.TryGetValue("productId",out var product) && !Belongs("products",product!.ToString()!)) { c.Result = new NotFoundResult(); return; }
  foreach(var arg in c.ActionArguments.Values.ToArray()) {
   if(arg == null) continue;
   var prop = arg.GetType().GetProperty("ShopId");
   if(prop?.CanWrite == true) { if(prop.GetValue(arg) is string supplied && supplied != shop) { c.Result = new ForbidResult(); return; } prop.SetValue(arg,shop); }
   if(arg.GetType().GetProperty("CategoryId")?.GetValue(arg) is string categoryId && !string.IsNullOrWhiteSpace(categoryId)) {
    using var categoryCheck=conn.CreateCommand(); categoryCheck.CommandText="SELECT COUNT(*) FROM categories WHERE id=$id AND is_active=1 AND (shop_id=$shop OR shop_id IS NULL)";
    categoryCheck.Parameters.AddWithValue("$id",categoryId);categoryCheck.Parameters.AddWithValue("$shop",shop);
    if(Convert.ToInt32(categoryCheck.ExecuteScalar())!=1){c.Result=new NotFoundResult();return;}
   }
   if(arg is CreateExpenseRequest expense && !string.IsNullOrEmpty(expense.LinkedProductId) && !Belongs("products",expense.LinkedProductId)) { c.Result=new NotFoundResult(); return; }
   if(arg is CreateExpenseRequest linked && !string.IsNullOrEmpty(linked.LinkedStockMovementId) && !Belongs("stock_movements",linked.LinkedStockMovementId)) { c.Result=new NotFoundResult(); return; }
   if(arg is CreateExpenseRequest or UpdateExpenseRequest) {
    var supplierId = arg is CreateExpenseRequest ce ? ce.SupplierId : ((UpdateExpenseRequest)arg).SupplierId;
    if(!string.IsNullOrEmpty(supplierId) && !Belongs("suppliers",supplierId)) { c.Result=new NotFoundResult(); return; }
   }
   if(arg is CreateUserRequest u && (!new[]{"owner","cashier","staff"}.Contains(u.Role) || !owner)) { c.Result = new ForbidResult(); return; }
   if(arg is CreateProductRequest createProduct) createProduct.DoneBy=p.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
   if(arg is InventoryOperationRequest operation) operation.DoneBy=p.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
   if(arg is RecordStockMovementRequest m) { if(!Belongs("products",m.ProductId)) { c.Result = new NotFoundResult(); return; } m.DoneBy=p.FindFirstValue(ClaimTypes.NameIdentifier); }
   if(arg is CreateSaleRequest sale) {
    sale.CashierId=p.FindFirstValue(ClaimTypes.NameIdentifier);
    CakeShop.Application.Services.SaleValidator.Validate(sale);
    if(sale.Items.Any(i=>!Belongs("products",i.ProductId))) { c.Result = new NotFoundResult(); return; }
    var key=CakeShop.Application.Services.SaleValidator.ResolveKey(sale, c.HttpContext.Request.Headers["Idempotency-Key"].FirstOrDefault());
    if(!string.IsNullOrWhiteSpace(key)) { using var cmd=conn.CreateCommand();cmd.CommandText="SELECT shop_id FROM orders WHERE local_id=$id";cmd.Parameters.AddWithValue("$id",key.Trim());var existing=cmd.ExecuteScalar();if(existing!=null && existing.ToString()!=shop){c.Result=new ForbidResult();return;} }
   }
  }
  await next();
 }
}
