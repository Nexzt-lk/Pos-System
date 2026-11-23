using CakeShop.Application.DTOs;
using CakeShop.Domain.Entities;
namespace CakeShop.Application.Interfaces;
public interface IReportService
{
    Task<SalesReportDto> GetSalesReportAsync(ReportPeriod period, DateTime? referenceDate = null, string? shopId = null, DateTime? startDate = null, DateTime? endDate = null);
}
