using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface ICategoryService
{
    Task<List<Category>> GetAllAsync(string shopId);
    Task<Category> CreateAsync(string shopId, string name, string codePrefix, string color = "#6366f1", string icon = "cake");
    Task DeleteAsync(string id, string shopId);
}
