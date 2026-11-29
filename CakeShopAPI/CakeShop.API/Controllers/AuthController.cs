using CakeShop.Application.Interfaces;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authorization;
using CakeShop.API.Security;
using CakeShop.Application.DTOs;
using CakeShop.Application.Services;
using Microsoft.AspNetCore.Mvc;

namespace CakeShop.API.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private async Task StartSession(AuthResponseDto result)
    {
        var user = await HttpContext.RequestServices.GetRequiredService<IUserRepository>().GetByIdAsync(result.User!.Id);
        if (user == null || string.IsNullOrWhiteSpace(user.ShopId)) throw new InvalidOperationException("Account has no assigned shop.");
        var claims = new[] { new Claim(ClaimTypes.NameIdentifier,user.Id), new Claim(ClaimTypes.Role,user.Role), new Claim("shop",user.ShopId), new Claim("iss","nexzt-local-api"), new Claim("aud","nexzt-pos"), new Claim("credential_version",ApiSecurity.Fingerprint(user.PasswordHash,user.PinHash)) };
        await HttpContext.SignInAsync(ApiSecurity.Scheme,new ClaimsPrincipal(new ClaimsIdentity(claims,ApiSecurity.Scheme)),new AuthenticationProperties { IsPersistent=false });
    }
    [HttpPost("logout")]
    public async Task<IActionResult> Logout() { await HttpContext.SignOutAsync(ApiSecurity.Scheme); return NoContent(); }
    private readonly IAuthService _auth;

    public AuthController(IAuthService auth)
    {
        _auth = auth;
    }

    /// <summary>
    /// Returns shop accounts for owner management
    /// </summary>
    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var users = await _auth.GetActiveUsersAsync();
        return Ok(users.Where(u => u.ShopId == User.FindFirstValue("shop")));
    }

    /// <summary>
    /// User login with username and password
    /// </summary>
    [AllowAnonymous]
    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request)
    {
        var result = await _auth.LoginAsync(request);
        if (!result.Success)
            return Unauthorized(new { message = result.Message ?? "Login failed." });

        await StartSession(result);
        return Ok(result);
    }

    /// <summary>
    /// Registers a new staff/cashier account
    /// </summary>
    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpDelete("users/{id}")]
    public async Task<IActionResult> DeleteUser(string id)
    {
        await _auth.DeleteUserAsync(id,User.FindFirstValue("shop")!,User.FindFirstValue(ClaimTypes.NameIdentifier)!);
        return NoContent();
    }

    [Authorize(Policy = ApiSecurity.OwnerOnly)]
    [HttpPost("users")]
    public async Task<IActionResult> CreateUser([FromBody] CreateUserRequest request)
    {
        var user = await _auth.CreateUserAsync(request);
        return CreatedAtAction(nameof(GetUsers), new { id = user.Id }, user);
    }
}
