using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;

namespace CakeShop.Application.Services;

public class ShopService : IShopService
{
    private readonly IShopRepository _shops;

    public ShopService(IShopRepository shops)
    {
        _shops = shops;
    }

    public async Task<ShopDto> GetCurrentShopAsync(string? shopId = null)
    {
        if (string.IsNullOrWhiteSpace(shopId)) throw new DomainException("Shop is required.");
        var shop = await _shops.GetCurrentShopAsync(shopId);
        if (shop == null) throw new NotFoundException("Shop is not configured.");

        return new ShopDto
        {
            Id = shop.Id,
            ShopCode = shop.ShopCode,
            Name = shop.Name,
            BranchCode = shop.BranchCode,
            Address = shop.Address,
            Phone = shop.Phone,
            Email = shop.Email,
            Currency = shop.Currency,
            ReceiptFooter = shop.ReceiptFooter
        };
    }

    public async Task<ShopDto> UpdateCurrentShopAsync(UpdateShopRequest req, string? shopId = null)
    {
        if (string.IsNullOrWhiteSpace(shopId)) throw new DomainException("Shop is required.");
        ShopValidator.Validate(req);
        var existing = await _shops.GetCurrentShopAsync(shopId) ?? throw new NotFoundException("Shop is not configured.");
        var shop = new Shop
        {
            Id = existing.Id,
            ShopCode = existing.ShopCode,
            Name = req.Name,
            BranchCode = req.BranchCode,
            Address = req.Address,
            Phone = req.Phone,
            Email = req.Email,
            Currency = req.Currency,
            ReceiptFooter = req.ReceiptFooter,
            UpdatedAt = DateTime.UtcNow
        };

        await _shops.UpsertAsync(shop);
        return new ShopDto
        {
            Id = shop.Id,
            ShopCode = shop.ShopCode,
            Name = shop.Name,
            BranchCode = shop.BranchCode,
            Address = shop.Address,
            Phone = shop.Phone,
            Email = shop.Email,
            Currency = shop.Currency,
            ReceiptFooter = shop.ReceiptFooter
        };
    }
}
