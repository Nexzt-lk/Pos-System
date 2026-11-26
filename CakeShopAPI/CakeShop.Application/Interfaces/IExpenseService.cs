using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IExpenseService
{
    Task<ExpenseDto> CreateAsync(CreateExpenseRequest request);
    Task<List<ExpenseDto>> GetAllAsync(string? shopId = null);
    Task<List<ExpenseDto>> GetByDateRangeAsync(DateOnly from, DateOnly to, string? shopId = null);
    Task<List<ExpenseDto>> ListAsync(string shopId, DateOnly? from, DateOnly? to, string? category, string? search);
    Task<ExpenseDto> UpdateAsync(string id, UpdateExpenseRequest request);
    Task DeleteAsync(string id);
}
