using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Services;
public class AuthService : IAuthService
{
    private readonly IUserRepository _users;
    private readonly IAuthSecurity _security;
    public AuthService(IUserRepository users,IAuthSecurity security){_users=users;_security=security;}
    public async Task<List<UserDto>> GetActiveUsersAsync() => (await _users.GetAllAsync(true)).Select(MapToDto).ToList();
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
        var username=(request.Username.Length>0?request.Username:request.Email ?? request.Name).Trim().ToLowerInvariant();
        if(!System.Text.RegularExpressions.Regex.IsMatch(username,@"^[a-z][a-z0-9._-]{2,31}$")||
           request.Role is not ("owner" or "cashier" or "staff")||string.IsNullOrWhiteSpace(request.ShopId)||
           request.Password==null||request.Password.Length is < 6 or > 1024)
            throw new DomainException("A valid username, role and password of 6-1024 characters are required.");
        if(await _users.GetByEmailAsync(username)!=null)throw new DomainException("Username is already in use.");
        var user=new User{ Name=username,Email=username,PinHash=CredentialHash.Hash(Guid.NewGuid().ToString("N")),PasswordHash=CredentialHash.Hash(request.Password),Role=request.Role,ShopId=request.ShopId,IsActive=true,CredentialResetRequired=false};
        await _users.AddAsync(user);
        _security.Audit(user.Id,"account_created");
        return MapToDto(user);
    }
    public async Task DeleteUserAsync(string id,string shopId,string actorId)
    {
        if(id==actorId)throw new DomainException("You cannot delete your own account.");
        var target=await _users.GetByIdAsync(id);
        if(target==null||target.ShopId!=shopId||!target.IsActive)throw new NotFoundException("Account not found.");
        if(target.Role=="owner"&&(await _users.GetAllAsync()).Count(u=>u.ShopId==shopId&&u.Role=="owner")<=1)
            throw new DomainException("The last owner cannot be deleted.");
        await _users.DeleteAsync(id);
        if((await _users.GetByIdAsync(id))?.IsActive==true)throw new DomainException("The last owner cannot be deleted.");
        _security.Audit(id,"account_deleted");
    }
    private static UserDto MapToDto(User u)=>new(){Id=u.Id,UserCode=u.UserCode,ShopId=u.ShopId,Name=u.Name,Email=u.Email,Username=u.Email,Role=u.Role,IsActive=u.IsActive,LastLogin=u.LastLogin,CredentialResetRequired=u.CredentialResetRequired};
}
