using System.Globalization;
using System.Text.RegularExpressions;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Services;

// Same rules as the desktop cashSessionRepo: one opening float per shop, terminal and business
// date, a valid non-negative amount with at most two decimals, and a valid terminal id.
public class CashSessionService(ICashSessionRepository sessions, BusinessTime time) : ICashSessionService
{
    private const decimal MaxFloat = 1_000_000_000m;

    public Task<CashSessionDto?> GetTodayAsync(string shopId, string? terminalId) =>
        GetByDateAsync(shopId, Today(), terminalId);

    public async Task<CashSessionDto?> GetByDateAsync(string shopId, string date, string? terminalId)
    {
        RequireShop(shopId);
        if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out _))
            throw new DomainException("Date must use the yyyy-MM-dd format.");
        var session = await sessions.GetByDateAsync(shopId, date, Terminal(terminalId));
        return session == null ? null : Map(session);
    }

    public async Task<List<CashSessionDto>> GetRecentAsync(string shopId, int? limit)
    {
        RequireShop(shopId);
        var take = Math.Clamp(limit ?? 30, 1, 100);
        return (await sessions.GetRecentAsync(shopId, take)).Select(Map).ToList();
    }

    public async Task<CashSessionDto> CreateAsync(CreateCashSessionRequest request)
    {
        var shopId = request.ShopId;
        RequireShop(shopId);
        if (request.OpeningFloat < 0 || request.OpeningFloat > MaxFloat || decimal.Round(request.OpeningFloat, 2) != request.OpeningFloat)
            throw new DomainException("Opening float must be a non-negative amount with at most two decimals.");
        var session = new CashSession
        {
            ShopId = shopId!, SessionDate = Today(), TerminalId = Terminal(request.TerminalId),
            CashierId = request.CashierId, CashierName = request.CashierName,
            OpeningFloat = request.OpeningFloat, Notes = request.Notes?.Trim(),
            CreatedAt = DateTime.UtcNow.ToString("o")
        };
        if (!await sessions.TryAddAsync(session))
            throw new ConflictException("An opening float already exists for this terminal and date.");
        return Map(session);
    }

    private string Today() => time.Local(DateTime.UtcNow).ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static void RequireShop(string? shopId)
    {
        if (string.IsNullOrWhiteSpace(shopId)) throw new DomainException("Shop is required.");
    }

    private static string Terminal(string? terminalId)
    {
        var id = string.IsNullOrWhiteSpace(terminalId) ? "T1" : terminalId;
        if (!Regex.IsMatch(id, "^[A-Za-z0-9]{1,16}$")) throw new DomainException("Invalid terminal ID.");
        return id;
    }

    private static CashSessionDto Map(CashSession s) => new()
    {
        Id = s.Id, ShopId = s.ShopId, SessionDate = s.SessionDate, TerminalId = s.TerminalId,
        CashierId = s.CashierId, CashierName = s.CashierName, OpeningFloat = s.OpeningFloat,
        Notes = s.Notes, CreatedAt = s.CreatedAt, SyncStatus = s.SyncStatus
    };
}
