using CakeShop.Application.DTOs;
namespace CakeShop.Application.Interfaces;
public interface IReportQueries
{
    Task<SalesReportDto> ReadAsync(ReportPeriod period, DateTime fromLocal, DateTime toLocal, string shopId);
}
