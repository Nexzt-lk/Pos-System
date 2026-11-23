using System.Globalization;
using CakeShop.Application.DTOs;
using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;
namespace CakeShop.Infrastructure.Repositories;

public sealed class ReportQueries(ISqliteConnectionFactory factory, BusinessTime time, IOrderRepository orders) : IReportQueries
{
    private static decimal Number(string? value) => string.IsNullOrEmpty(value) ? 0 : decimal.Parse(value, CultureInfo.InvariantCulture);
    private const string Filter = "o.status='completed' AND o.shop_id=$shop AND julianday(o.created_at)>=julianday($from) AND julianday(o.created_at)<julianday($to)";
    public async Task<SalesReportDto> ReadAsync(ReportPeriod period, DateTime fromLocal, DateTime toLocal, string shopId)
    {
        var from = time.Utc(fromLocal); var to = time.Utc(toLocal);
        using var db = factory.CreateConnection();
        db.CreateAggregate<string?, decimal>("money_sum", 0m, (sum, value) => sum + Number(value));
        db.CreateFunction<string?, string?, decimal>("money_product", (price, quantity) => SalePricing.Round(Number(price) * Number(quantity)));
        db.CreateFunction<string, string>("business_date", utc => time.Local(BusinessTime.ParseUtc(utc)).ToString("yyyy-MM-dd",CultureInfo.InvariantCulture));
        db.CreateFunction<string, int>("business_hour", utc => time.Local(BusinessTime.ParseUtc(utc)).Hour);
        using var snapshot = db.BeginTransaction(deferred: true);
        SqliteCommand Command(string sql)
        {
            var cmd = db.CreateCommand(); cmd.Transaction = snapshot; cmd.CommandText = sql;
            cmd.Parameters.AddWithValue("$shop",shopId); cmd.Parameters.AddWithValue("$from",from.ToString("o")); cmd.Parameters.AddWithValue("$to",to.ToString("o"));
            cmd.Parameters.AddWithValue("$localFrom",fromLocal.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture));
            cmd.Parameters.AddWithValue("$localTo",toLocal.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture)); return cmd;
        }
        async Task<decimal> Sum(string sql)
        {
            using var cmd = Command(sql); return Convert.ToDecimal(await cmd.ExecuteScalarAsync(),CultureInfo.InvariantCulture);
        }
        var report = new SalesReportDto { Period=period, FromDate=from, ToDate=to, StartDate=DateOnly.FromDateTime(fromLocal), EndDate=DateOnly.FromDateTime(toLocal.AddDays(-1)) };
        using (var cmd = Command($"SELECT COUNT(*),money_sum(total_amount),money_sum(discount_amount),money_sum(tax_amount) FROM orders o WHERE {Filter}"))
        using (var r = await cmd.ExecuteReaderAsync())
        { await r.ReadAsync(); report.OrderCount=r.GetInt32(0);report.TotalSales=r.GetDecimal(1);report.TotalDiscount=r.GetDecimal(2);report.TotalTax=r.GetDecimal(3); }
        report.TotalSubtotal=await Sum($"SELECT money_sum(subtotal) FROM orders o WHERE {Filter}");
        var previousStart=period==ReportPeriod.Monthly ? fromLocal.AddMonths(-1) : fromLocal.Subtract(toLocal-fromLocal);
        using(var previous=Command($"SELECT COUNT(*),money_sum(total_amount) FROM orders o WHERE {Filter}")) {
            previous.Parameters["$from"].Value=time.Utc(previousStart).ToString("o");
            previous.Parameters["$to"].Value=from.ToString("o");
            using var reader=await previous.ExecuteReaderAsync(); await reader.ReadAsync();
            report.PreviousOrderCount=reader.GetInt32(0);report.PreviousSales=reader.GetDecimal(1);
        }
        using(var items=Command($"SELECT i.product_id,i.product_name,COALESCE(i.item_code,''),COALESCE(c.name,'General'),AVG(CAST(i.unit_price AS NUMERIC)),AVG(CAST(COALESCE(i.cost_price,0) AS NUMERIC)),money_sum(i.quantity),money_sum(i.discount),money_sum(i.subtotal),money_sum(money_product(i.cost_price,i.quantity)) FROM order_items i JOIN orders o ON o.id=i.order_id LEFT JOIN products p ON p.id=i.product_id LEFT JOIN categories c ON c.id=p.category_id WHERE {Filter} GROUP BY i.product_id,i.product_name,i.item_code,c.name"))
        using(var reader=await items.ExecuteReaderAsync())
            while(await reader.ReadAsync()) report.ItemBreakdown.Add(new() { ProductId=reader.IsDBNull(0)?"":reader.GetString(0),ProductName=reader.GetString(1),ItemCode=reader.GetString(2),CategoryName=reader.GetString(3),AverageUnitPrice=reader.GetDecimal(4),AverageCostPrice=reader.GetDecimal(5),Quantity=reader.GetDecimal(6),Discount=reader.GetDecimal(7),Revenue=reader.GetDecimal(8),Cost=reader.GetDecimal(9) });
        report.TotalItemsSold=await Sum($"SELECT money_sum(i.quantity) FROM order_items i JOIN orders o ON o.id=i.order_id WHERE {Filter}");
        report.TotalExpenses=await Sum("SELECT money_sum(amount) FROM expenses WHERE shop_id=$shop AND expense_date >= $localFrom AND expense_date < $localTo");
        report.CostOfGoodsSold=await Sum($"SELECT money_sum(money_product(i.cost_price,i.quantity)) FROM order_items i JOIN orders o ON o.id=i.order_id WHERE {Filter}");
        // TotalAmount already includes discounts and tax. Never subtract the discount a second time.
        report.NetIncome=report.TotalSales-report.TotalTax;
        report.ProfitEstimate=report.NetIncome-report.CostOfGoodsSold-report.TotalExpenses;
        using (var cmd=Command($"SELECT i.product_name,money_sum(i.quantity),money_sum(i.subtotal) AS revenue FROM order_items i JOIN orders o ON o.id=i.order_id WHERE {Filter} GROUP BY i.product_id,i.product_name ORDER BY CAST(revenue AS NUMERIC) DESC LIMIT 10"))
        using (var r=await cmd.ExecuteReaderAsync())
            while(await r.ReadAsync()) report.TopProducts.Add(new() { ProductName=r.GetString(0),QuantitySold=r.GetDecimal(1),Revenue=r.GetDecimal(2) });
        var days=new Dictionary<DateOnly,DailyBreakdownDto>();
        using(var cmd=Command($"SELECT business_date(o.created_at),money_sum(total_amount),COUNT(*) FROM orders o WHERE {Filter} GROUP BY business_date(o.created_at)"))
        using(var r=await cmd.ExecuteReaderAsync())
            while(await r.ReadAsync()) { var date=DateOnly.ParseExact(r.GetString(0),"yyyy-MM-dd",CultureInfo.InvariantCulture); days[date]=new(){Date=date,Sales=r.GetDecimal(1),OrderCount=r.GetInt32(2)}; }
        using(var cmd=Command("SELECT expense_date,money_sum(amount) FROM expenses WHERE shop_id=$shop AND expense_date >= $localFrom AND expense_date < $localTo GROUP BY expense_date"))
        using(var r=await cmd.ExecuteReaderAsync())
            while(await r.ReadAsync()) { var date=DateOnly.ParseExact(r.GetString(0),"yyyy-MM-dd",CultureInfo.InvariantCulture); if(!days.TryGetValue(date,out var day)) days[date]=day=new(){Date=date};day.Expenses=r.GetDecimal(1); }
        report.DailyBreakdown=days.Values.OrderBy(d=>d.Date).ToList();
        var slotExpression=period==ReportPeriod.Daily ? "printf('%02d:00',business_hour(o.created_at))" : "business_date(o.created_at)";
        var slots=new Dictionary<string,ReportTimelineDto>();
        using(var cmd=Command($"SELECT {slotExpression},COUNT(*),money_sum(total_amount),money_sum(discount_amount) FROM orders o WHERE {Filter} GROUP BY {slotExpression}"))
        using(var reader=await cmd.ExecuteReaderAsync())
            while(await reader.ReadAsync()) { var label=reader.GetString(0);slots[label]=new(){Label=label,Orders=reader.GetInt32(1),Revenue=reader.GetDecimal(2),Discount=reader.GetDecimal(3)}; }
        if(period==ReportPeriod.Daily) {
            var hours=slots.Keys.Select(key=>int.Parse(key[..2])).ToArray();
            var first=hours.Length>0?Math.Min(6,hours.Min()):6;var last=hours.Length>0?Math.Max(22,hours.Max()):22;
            for(var hour=first;hour<=last;hour++) {var label=$"{hour:D2}:00";var point=slots.GetValueOrDefault(label)??new(){Label=label};point.Hour=label;report.Timeline.Add(point);}
        } else {
            for(var date=fromLocal.Date;date<toLocal.Date;date=date.AddDays(1)) {var label=date.ToString("yyyy-MM-dd",CultureInfo.InvariantCulture);var point=slots.GetValueOrDefault(label)??new(){Label=label};point.Date=label;report.Timeline.Add(point);}
        }
        report.PaymentBreakdown=new();
        using(var cmd=Command($"SELECT UPPER(p.method),money_sum(p.amount),COUNT(*) FROM payments p JOIN orders o ON o.id=p.order_id WHERE {Filter} GROUP BY UPPER(p.method)"))
        using(var r=await cmd.ExecuteReaderAsync())
            while(await r.ReadAsync()) {
                if(r.GetString(0)=="CASH") { report.PaymentBreakdown.CashAmount=r.GetDecimal(1);report.PaymentBreakdown.CashCount=r.GetInt32(2); }
                if(r.GetString(0)=="TRANSFER") { report.PaymentBreakdown.TransferAmount=r.GetDecimal(1);report.PaymentBreakdown.TransferCount=r.GetInt32(2); }
                if(r.GetString(0)=="CARD") { report.PaymentBreakdown.CardAmount=r.GetDecimal(1);report.PaymentBreakdown.CardCount=r.GetInt32(2); }
            }
        var paid=report.PaymentBreakdown.CashAmount+report.PaymentBreakdown.CardAmount+report.PaymentBreakdown.TransferAmount;
        if(paid>0){report.PaymentBreakdown.TransferPercentage=Math.Round(report.PaymentBreakdown.TransferAmount/paid*100,1);report.PaymentBreakdown.CashPercentage=Math.Round(report.PaymentBreakdown.CashAmount/paid*100,1);report.PaymentBreakdown.CardPercentage=Math.Round(report.PaymentBreakdown.CardAmount/paid*100,1);}
        using(var cmd=Command($"SELECT COALESCE(c.id,''),COALESCE(c.name,'Uncategorized'),money_sum(i.quantity),money_sum(i.subtotal) FROM order_items i JOIN orders o ON o.id=i.order_id LEFT JOIN products p ON p.id=i.product_id LEFT JOIN categories c ON c.id=p.category_id WHERE {Filter} GROUP BY c.id,c.name"))
        using(var r=await cmd.ExecuteReaderAsync())
            while(await r.ReadAsync()) report.CategoryBreakdown.Add(new(){CategoryId=r.GetString(0),CategoryName=r.GetString(1),QuantitySold=r.GetDecimal(2),Revenue=r.GetDecimal(3)});
        var categoryTotal=report.CategoryBreakdown.Sum(c=>c.Revenue);
        foreach(var category in report.CategoryBreakdown) category.Percentage=categoryTotal>0?Math.Round(category.Revenue/categoryTotal*100,1):0;
        report.CategoryBreakdown=report.CategoryBreakdown.OrderByDescending(c=>c.Revenue).ToList();
        var peak=report.Timeline.Where(point=>point.Orders>0).OrderByDescending(point=>point.Revenue).FirstOrDefault();
        if(peak!=null)report.PeakSlot=new(){TimeSlot=peak.Label,OrderCount=peak.Orders,Revenue=peak.Revenue};
        snapshot.Commit();
        report.RecentOrders=(await orders.GetByDateRangeAsync(from,to,shopId,50)).Where(o=>o.Status=="completed").Select(OrderService.MapToDto).ToList();
        return report;
    }
}
