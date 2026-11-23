using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IShopService
{
    Task<ShopDto> GetCurrentShopAsync(string? shopId = null);
    Task<ShopDto> UpdateCurrentShopAsync(UpdateShopRequest req, string? shopId = null);
}
