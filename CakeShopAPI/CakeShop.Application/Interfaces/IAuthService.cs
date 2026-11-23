using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IAuthService
{
    Task<List<UserDto>> GetActiveUsersAsync();
    Task<AuthResponseDto> LoginAsync(LoginRequest request);
    Task<UserDto> CreateUserAsync(CreateUserRequest request);
    Task DeleteUserAsync(string id,string shopId,string actorId);
}
