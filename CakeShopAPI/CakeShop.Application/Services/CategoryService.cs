
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;

namespace CakeShop.Application.Services;

public class CategoryService : ICategoryService
{
    private readonly ICategoryRepository _categories;

    public CategoryService(ICategoryRepository categories)
    {
        _categories = categories;
    }

    public async Task<List<Category>> GetAllAsync(string shopId)
    {
        if (string.IsNullOrWhiteSpace(shopId)) throw new DomainException("Shop is required.");
        return (await _categories.GetAllAsync()).Where(category => category.ShopId == null || category.ShopId == shopId).ToList();
    }

    public async Task<Category> CreateAsync(string shopId, string name, string codePrefix, string color = "#6366f1", string icon = "cake")
    {
        if (string.IsNullOrWhiteSpace(shopId) || string.IsNullOrWhiteSpace(name) || name.Length > 200 || string.IsNullOrWhiteSpace(codePrefix) || codePrefix.Length > 20) throw new DomainException("Shop, name and category prefix are required.");
        var prefix = codePrefix.Trim().ToUpperInvariant();

        var existing = await _categories.GetByPrefixAsync(prefix);
        if (existing != null)
            throw new ConflictException($"Prefix '{prefix}' is already used by another category.");

        var category = new Category
        {
            ShopId = shopId,
            Name = NameFormatter.Format(name),
            CodePrefix = prefix,
            Color = color,
            Icon = icon
        };

        await _categories.AddAsync(category);
        return category;
    }

    public async Task DeleteAsync(string id, string shopId)
    {
        var category = await _categories.GetByIdAsync(id);
        if (category == null || category.ShopId != shopId) throw new NotFoundException("Shop category not found. Shared categories are read-only.");
        await _categories.DeleteAsync(id);
    }
}