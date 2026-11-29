using System.Security.Claims;
using CakeShop.Application.Interfaces;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
namespace CakeShop.API.Security;
public static class ApiSecurity
{
 public const string Scheme = "NexztSession";
 // Role policies, applied with [Authorize(Policy = ...)] on controllers and actions. Every route already
 // requires a signed-in user (the fallback policy); these add the role a route needs on top of that.
 public const string OwnerOnly = "OwnerOnly";
 public const string ManagerOrOwner = "ManagerOrOwner";
 public static void Register(IServiceCollection services)
 {
  services.AddAuthentication(Scheme).AddCookie(Scheme, o => {
   o.Cookie.Name = "Nexzt.Session"; o.Cookie.HttpOnly = true; o.Cookie.SameSite = SameSiteMode.Strict;
   o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
   // No fixed shift limit: shop hours vary, so a login lasts until Logout or until the POS app is closed
   // (the cookie is not persistent). Each request still re-checks that the account is active and its
   // password unchanged, so deactivating a user or resetting a password ends their session at once.
   o.ExpireTimeSpan = TimeSpan.FromDays(30); o.SlidingExpiration = true;
   o.Events.OnRedirectToLogin = c => { c.Response.StatusCode = 401; return Task.CompletedTask; };
   o.Events.OnRedirectToAccessDenied = c => { c.Response.StatusCode = 403; return Task.CompletedTask; };
   o.Events.OnValidatePrincipal = async c => {
    var p = c.Principal!;
    var user = await c.HttpContext.RequestServices.GetRequiredService<IUserRepository>().GetByIdAsync(p.FindFirstValue(ClaimTypes.NameIdentifier) ?? "");
    if (user == null || !user.IsActive || user.CredentialResetRequired || user.ShopId != p.FindFirstValue("shop") || user.Role != p.FindFirstValue(ClaimTypes.Role) || Fingerprint(user.PasswordHash, user.PinHash) != p.FindFirstValue("credential_version") || p.FindFirstValue("iss") != "nexzt-local-api" || p.FindFirstValue("aud") != "nexzt-pos") {
     c.RejectPrincipal(); await c.HttpContext.SignOutAsync(Scheme);
    }
   };
  });
  services.AddAuthorization(o => {
   o.FallbackPolicy = new AuthorizationPolicyBuilder(Scheme).RequireAuthenticatedUser().Build();
   o.AddPolicy(OwnerOnly, p => p.AddAuthenticationSchemes(Scheme).RequireAuthenticatedUser().RequireRole("owner"));
   o.AddPolicy(ManagerOrOwner, p => p.AddAuthenticationSchemes(Scheme).RequireAuthenticatedUser().RequireRole("owner", "manager"));
  });
  services.AddScoped<ShopScopeFilter>();
 }
 public static string Fingerprint(string? password, string pin) => Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(password + "|" + pin)));
}
