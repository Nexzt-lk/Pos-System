using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;

namespace CakeShop.Application.Services;

public class AuthService : IAuthService
{
    private readonly IUserRepository _users;

    private readonly IAuthSecurity _security;
    public AuthService(IUserRepository users,IAuthSecurity security){_users=users;_security=security;}
    public async Task<List<UserDto>> GetActiveUsersAsync()
    {
        var users = await _users.GetAllAsync(includeInactive: false);
        return users.Select(MapToDto).ToList();
    }

    public async Task<AuthResponseDto> LoginAsync(LoginRequest request)
    {
        var username=(request.Username ?? request.Email ?? "").Trim();
        var user=string.IsNullOrWhiteSpace(username)?null:await _users.GetByEmailAsync(username);
        var key=user==null?"unknown":"user:"+user.Id;
        if(!_security.TryAttempt(key)){_security.Audit(user?.Id,"throttled");return new(){Success=false,Message="Too many attempts. Try again later."};}
        var password=request.Password ?? "";
        var matches=CredentialHash.Verify(password.Length is >= 6 and <= 1024?password:"",user?.PasswordHash);
        if(!matches||user==null||!user.IsActive||user.CredentialResetRequired)
        {
            _security.Audit(user?.Id,user?.CredentialResetRequired==true?"reset_required":"login_failed");
            return new(){Success=false,Message="Login failed. Check your credentials or ask the administrator to reset them."};
        }
        user.LastLogin=DateTime.UtcNow;
        await _users.UpdateAsync(user);
        _security.ClearAttempts(key);
        _security.Audit(user.Id,"login_success");
        return new(){Success=true,User=MapToDto(user)};
    }
    public async Task<UserDto> CreateUserAsync(CreateUserRequest request)
    {
        var user = new User
        {
            Name = request.Name,
            Email = request.Email,
            PinHash = request.Pin, // Stores PIN
            Role = request.Role,
            ShopId = request.ShopId,
            IsActive = true
        };

        await _users.AddAsync(user);
        return MapToDto(user);
    }

    private static UserDto MapToDto(User u)=>new(){Id=u.Id,ShopId=u.ShopId,Name=u.Name,Email=u.Email,Username=u.Email,Role=u.Role,IsActive=u.IsActive,LastLogin=u.LastLogin,CredentialResetRequired=u.CredentialResetRequired};
}
