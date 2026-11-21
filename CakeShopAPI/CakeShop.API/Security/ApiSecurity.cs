using System.Security.Claims;
using CakeShop.Application.Interfaces;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
namespace CakeShop.API.Security;
public static class ApiSecurity
{
 public const string Scheme = "NexztSession";
 public static void Register(IServiceCollection services)
 {
  services.AddAuthentication(Scheme).AddCookie(Scheme, o => {
   o.Cookie.Name = "Nexzt.Session"; o.Cookie.HttpOnly = true; o.Cookie.SameSite = SameSiteMode.Strict;
   o.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
   o.ExpireTimeSpan = TimeSpan.FromHours(8); o.SlidingExpiration = false;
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
  services.AddAuthorization(o => o.FallbackPolicy = new AuthorizationPolicyBuilder(Scheme).RequireAuthenticatedUser().Build());
  services.AddScoped<ShopScopeFilter>();
 }
 public static string Fingerprint(string? password, string pin) => Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(password + "|" + pin)));
}
