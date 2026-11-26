using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;

public interface ICashSessionRepository
{
    Task<CashSession?> GetByDateAsync(string shopId, string date, string terminalId);
    Task<List<CashSession>> GetRecentAsync(string shopId, int limit);
    // Returns false when a session already exists for the shop, date and terminal.
    Task<bool> TryAddAsync(CashSession session);
}

public interface ICashSessionService
{
    Task<CashSessionDto?> GetTodayAsync(string shopId, string? terminalId);
    Task<CashSessionDto?> GetByDateAsync(string shopId, string date, string? terminalId);
    Task<List<CashSessionDto>> GetRecentAsync(string shopId, int? limit);
    Task<CashSessionDto> CreateAsync(CreateCashSessionRequest request);
}
