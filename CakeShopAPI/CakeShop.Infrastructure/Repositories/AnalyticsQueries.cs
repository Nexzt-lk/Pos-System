using System.Globalization;
using System.Text.Json.Nodes;
using CakeShop.Application.Interfaces;
using CakeShop.Application.Services;
using CakeShop.Infrastructure.Data;
using Microsoft.Data.Sqlite;

namespace CakeShop.Infrastructure.Repositories;

using Row = Dictionary<string, object?>;

// Port of CakeShopPOS/electron/db/repositories/analytics/*. The SQL is kept as close to the desktop
// text as possible and the result keeps the desktop property names, so both backends return the
// same report. Read-only: nothing here writes to the database.
public class AnalyticsQueries(ISqliteConnectionFactory factory, BusinessTime time) : IAnalyticsQueries
{
    private const string DefaultShop = "b0000000-0000-0000-0000-000000000001";
    // Same columns the desktop store converts to numbers when it reads rows.
    private static readonly HashSet<string> MoneyColumns = new()
    {
        "price", "cost_price", "unit_price", "cost_per_unit", "amount", "subtotal", "discount", "discount_amount",
        "tax_amount", "total_amount", "total_cost", "cash_given", "change_given", "opening_float"
    };

    // ------------------------------------------------------------------ SQL fragments
    private static string Shop(string column) =>
        $"($specific = 0 OR {column} = $shop OR ({column} IS NULL AND $shop = '{DefaultShop}'))";
    private static string Day(string column) => $"COALESCE(business_date({column}), substr({column}, 1, 10))";
    private static string Completed(string a) => $"(LOWER({a}status) = 'completed' OR {a}status IS NULL OR {a}status = '')";
    private static string OrderRange(string a) =>
        $"{Day(a + "created_at")} >= $from AND {Day(a + "created_at")} <= $to AND {Completed(a)} AND {Shop(a + "shop_id")}";
    private const string ExpenseDay = "COALESCE(substr(expense_date, 1, 10), substr(created_at, 1, 10), date('now'))";

    public Task<JsonObject> GetReportAsync(string shopId, AnalyticsRange range)
    {
        using var db = factory.CreateConnection();
        RegisterFunctions(db);
        var q = new Query(db, range.Start, range.End, shopId);

        // 1. Sales summary and growth
        var summary = q.One($@"SELECT count(*) AS total_orders,
            COALESCE((sum(money_cents(total_amount)) / 100.0), 0) AS total_revenue,
            COALESCE((sum(money_cents(subtotal)) / 100.0), 0) AS total_subtotal,
            COALESCE((sum(money_cents(discount_amount)) / 100.0), 0) AS total_discount,
            COALESCE((sum(money_cents(tax_amount)) / 100.0), 0) AS total_tax,
            COALESCE(avg(total_amount), 0) AS avg_order_value
            FROM orders WHERE {OrderRange("")}");
        var previous = new Query(db, range.PreviousStart, range.PreviousEnd, shopId).One($@"SELECT count(*) AS total_orders,
            COALESCE((sum(money_cents(total_amount)) / 100.0), 0) AS total_revenue FROM orders WHERE {OrderRange("")}");
        var items = q.One($@"SELECT COALESCE(sum(oi.quantity), 0) AS total_items_sold,
            COALESCE((sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) AS total_cost
            FROM order_items oi JOIN orders o ON oi.order_id = o.id LEFT JOIN products p ON oi.product_id = p.id
            WHERE {OrderRange("o.")}");

        var totalRevenue = D(summary, "total_revenue");
        var totalOrders = D(summary, "total_orders");
        var totalDiscount = D(summary, "total_discount");
        var totalCost = D(items, "total_cost");
        var netRevenue = totalRevenue - D(summary, "total_tax");
        var estimatedProfit = netRevenue - totalCost;
        var profitMargin = totalRevenue > 0 ? estimatedProfit / totalRevenue * 100 : 0;
        var prevRevenue = D(previous, "total_revenue");
        var prevOrders = D(previous, "total_orders");
        var revenueGrowth = prevRevenue > 0 ? Fix((totalRevenue - prevRevenue) / prevRevenue * 100, 1) : totalRevenue > 0 ? 100 : 0;
        var ordersGrowth = prevOrders > 0 ? Fix((totalOrders - prevOrders) / prevOrders * 100, 1) : totalOrders > 0 ? 100 : 0;

        // 2. Timeline (hourly for one day, otherwise daily)
        var timeline = range.Period == "daily" ? HourlyTimeline(q) : DailyTimeline(q, range);

        // 3. Payments
        var paymentRows = q.Rows($@"SELECT UPPER(COALESCE(p.method, 'CASH')) AS method,
            COALESCE((sum(money_cents(p.amount)) / 100.0), 0) AS total_amount, count(p.id) AS payment_count
            FROM payments p JOIN orders o ON p.order_id = o.id WHERE {OrderRange("o.")}
            GROUP BY UPPER(COALESCE(p.method, 'CASH')) ORDER BY total_amount DESC");
        var paymentTotal = paymentRows.Sum(r => D(r, "total_amount"));
        var paymentBreakdown = paymentRows.Select(r => new Row
        {
            ["method"] = r["method"], ["total_amount"] = r["total_amount"], ["count"] = r["payment_count"],
            ["percent"] = paymentTotal > 0 ? Fix(D(r, "total_amount") / paymentTotal * 100, 1) : 0
        }).ToList();

        // 4-5. Top products and categories
        var topProducts = q.Rows($@"SELECT COALESCE(oi.product_name, p.name, 'Unknown Item') AS product_name,
            COALESCE(sum(oi.quantity), 0) AS total_qty, COALESCE((sum(money_cents(oi.subtotal)) / 100.0), 0) AS total_revenue
            FROM order_items oi JOIN orders o ON oi.order_id = o.id LEFT JOIN products p ON oi.product_id = p.id
            WHERE {OrderRange("o.")} GROUP BY COALESCE(oi.product_name, p.name, 'Unknown Item')
            ORDER BY total_revenue DESC LIMIT 8");
        var categoryRows = q.Rows($@"SELECT COALESCE(c.name, 'General') AS category_name, COALESCE(c.color, '#16a34a') AS color,
            COALESCE(sum(oi.quantity), 0) AS total_qty, COALESCE((sum(money_cents(oi.subtotal)) / 100.0), 0) AS total_revenue
            FROM order_items oi JOIN orders o ON oi.order_id = o.id LEFT JOIN products p ON oi.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id WHERE {OrderRange("o.")}
            GROUP BY COALESCE(c.name, 'General') ORDER BY total_revenue DESC");

        // 6. Peak slot: the busiest timeline entry that has sales
        var peak = timeline.Where(t => D(t, "revenue") > 0 || D(t, "orders") > 0).OrderByDescending(t => D(t, "revenue")).FirstOrDefault();

        // 7. Order ledger
        var recentOrders = q.Rows($@"SELECT o.id, o.order_no, o.created_at, COALESCE(o.subtotal, o.total_amount) AS subtotal,
            COALESCE(o.tax_amount, 0) AS tax_amount, o.total_amount, COALESCE(o.discount_amount, 0) AS discount_amount,
            COALESCE(o.status, 'completed') AS status,
            COALESCE((SELECT sum(quantity) FROM order_items WHERE order_id = o.id), 0) AS items_count,
            CASE WHEN (SELECT count(DISTINCT UPPER(method)) FROM payments WHERE order_id = o.id) > 1 THEN 'MIXED'
                 ELSE COALESCE((SELECT UPPER(method) FROM payments WHERE order_id = o.id LIMIT 1), 'CASH') END AS payment_method,
            COALESCE(o.cashier_name, u.name, '') AS cashier_name, COALESCE(o.terminal_id, 'T1') AS terminal_id,
            COALESCE(o.shop_id, '{DefaultShop}') AS shop_id
            FROM orders o LEFT JOIN users u ON o.cashier_id = u.id WHERE {OrderRange("o.")} ORDER BY o.created_at DESC");

        // 8. Item performance
        var itemBreakdown = q.Rows($@"SELECT COALESCE(oi.product_id, p.id, '') AS product_id,
            COALESCE(oi.product_name, p.name, 'Unknown Item') AS product_name, COALESCE(oi.item_code, p.item_code, '-') AS item_code,
            COALESCE(c.name, 'General') AS category_name, COALESCE(avg(oi.unit_price), p.price, 0) AS avg_unit_price,
            COALESCE(avg(oi.cost_price), p.cost_price, 0) AS avg_cost_price, COALESCE(sum(oi.quantity), 0) AS total_qty,
            COALESCE(sum(oi.discount), 0) AS total_discount, COALESCE((sum(money_cents(oi.subtotal)) / 100.0), 0) AS total_revenue,
            COALESCE((sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) AS total_cogs,
            COALESCE((sum(money_cents(oi.subtotal)) / 100.0) - (sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) AS gross_profit
            FROM order_items oi JOIN orders o ON oi.order_id = o.id LEFT JOIN products p ON oi.product_id = p.id
            LEFT JOIN categories c ON p.category_id = c.id WHERE {OrderRange("o.")}
            GROUP BY COALESCE(oi.product_name, p.name, 'Unknown Item'), COALESCE(oi.item_code, p.item_code, '-')
            ORDER BY total_revenue DESC");
        foreach (var item in itemBreakdown)
        {
            item["margin_pct"] = D(item, "total_revenue") > 0 ? Fix(D(item, "gross_profit") / D(item, "total_revenue") * 100, 1) : 0;
            item["revenue_share_pct"] = totalRevenue > 0 ? Fix(D(item, "total_revenue") / totalRevenue * 100, 1) : 0;
        }

        // 9. Expenses, staff, terminals, inventory and damage
        var expenseFilter = $"{ExpenseDay} >= $from AND {ExpenseDay} <= $to AND {Shop("shop_id")}";
        var expenseSummary = q.One($@"SELECT COALESCE((sum(money_cents(amount)) / 100.0), 0) AS total_expenses, count(*) AS expense_count
            FROM expenses WHERE {expenseFilter}");
        var expenseCategories = q.Rows($@"SELECT COALESCE(category, 'General') AS category,
            COALESCE((sum(money_cents(amount)) / 100.0), 0) AS total_amount, count(*) AS count
            FROM expenses WHERE {expenseFilter} GROUP BY COALESCE(category, 'General') ORDER BY total_amount DESC");
        var cashierPerformance = q.Rows($@"SELECT COALESCE(o.cashier_name, u.name, 'Cashier') AS cashier_name, count(o.id) AS orders_count,
            COALESCE((sum(money_cents(o.total_amount)) / 100.0), 0) AS total_revenue,
            COALESCE((sum(money_cents(o.discount_amount)) / 100.0), 0) AS total_discount, COALESCE(avg(o.total_amount), 0) AS avg_ticket
            FROM orders o LEFT JOIN users u ON o.cashier_id = u.id WHERE {OrderRange("o.")}
            GROUP BY COALESCE(o.cashier_name, u.name, 'Cashier') ORDER BY total_revenue DESC");
        var terminalPerformance = q.Rows($@"SELECT COALESCE(terminal_id, 'T1') AS terminal_id, count(id) AS orders_count,
            COALESCE((sum(money_cents(total_amount)) / 100.0), 0) AS total_revenue
            FROM orders WHERE {OrderRange("")} GROUP BY COALESCE(terminal_id, 'T1') ORDER BY total_revenue DESC");
        var inventory = q.One($@"SELECT count(p.id) AS total_products,
            COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.cost_price, 0))) / 100.0), 0) AS total_cost_value,
            COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.price, 0))) / 100.0), 0) AS total_retail_value,
            sum(CASE WHEN COALESCE(i.quantity, 0) <= COALESCE(i.min_quantity, 5) AND COALESCE(i.quantity, 0) > 0 THEN 1 ELSE 0 END) AS low_stock_count,
            sum(CASE WHEN COALESCE(i.quantity, 0) <= 0 THEN 1 ELSE 0 END) AS out_of_stock_count
            FROM products p LEFT JOIN inventory i ON p.id = i.product_id AND {Shop("i.shop_id")}
            WHERE (p.is_active = 1 OR p.is_active IS NULL) AND {Shop("p.shop_id")}");
        var damageSummary = q.One($@"SELECT COALESCE(sum(quantity * COALESCE(cost_per_unit, 0)), 0) AS damage_cost,
            COALESCE(sum(quantity), 0) AS damage_qty, count(*) AS damage_events
            FROM stock_movements WHERE type = 'DAMAGE' AND {Day("created_at")} >= $from AND {Day("created_at")} <= $to AND {Shop("shop_id")}");
        var detailedExpenses = q.Rows($@"SELECT id, COALESCE(category, 'General') AS category, COALESCE(description, '') AS description,
            COALESCE(amount, 0) AS amount, {ExpenseDay} AS expense_date, COALESCE(added_by, 'Staff') AS added_by,
            COALESCE(payment_method, 'CASH') AS payment_method, COALESCE(supplier_name, invoice_no, '') AS notes,
            COALESCE(shop_id, '{DefaultShop}') AS shop_id
            FROM expenses WHERE {expenseFilter} ORDER BY expense_date DESC, created_at DESC");
        var lowStockList = q.Rows($@"SELECT p.id, p.name AS product_name, COALESCE(p.item_code, '-') AS item_code,
            COALESCE(c.name, 'General') AS category_name, COALESCE(i.quantity, 0) AS current_stock,
            COALESCE(i.min_quantity, 5) AS min_quantity, COALESCE(p.cost_price, 0) AS cost_price, COALESCE(p.price, 0) AS price,
            COALESCE(p.unit, 'pcs') AS unit, COALESCE(p.shop_id, '{DefaultShop}') AS shop_id
            FROM products p LEFT JOIN inventory i ON p.id = i.product_id AND {Shop("i.shop_id")}
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE (p.is_active = 1 OR p.is_active IS NULL) AND {Shop("p.shop_id")}
              AND COALESCE(i.quantity, 0) <= COALESCE(i.min_quantity, 5) ORDER BY current_stock ASC LIMIT 50");
        var damageLossList = q.Rows($@"SELECT sm.id, COALESCE(p.name, 'Unknown Item') AS product_name, sm.quantity,
            COALESCE(sm.cost_per_unit, p.cost_price, 0) AS cost_per_unit,
            COALESCE(sm.quantity * COALESCE(sm.cost_per_unit, p.cost_price, 0), 0) AS total_cost,
            COALESCE(sm.note, '-') AS note, sm.created_at, COALESCE(sm.shop_id, p.shop_id, '{DefaultShop}') AS shop_id
            FROM stock_movements sm LEFT JOIN products p ON sm.product_id = p.id
            WHERE sm.type = 'DAMAGE' AND {Day("sm.created_at")} >= $from AND {Day("sm.created_at")} <= $to AND {Shop("sm.shop_id")}
            ORDER BY sm.created_at DESC LIMIT 50");

        // Cash drawer and profit
        var cashPayments = paymentRows.FirstOrDefault(r => (string?)r["method"] == "CASH") is { } cashRow ? D(cashRow, "total_amount") : 0;
        var cashExpenses = detailedExpenses.Where(e => string.Equals(S(e, "payment_method"), "CASH", StringComparison.OrdinalIgnoreCase)).Sum(e => D(e, "amount"));
        var netCash = cashPayments - cashExpenses;
        var totalExpenses = D(expenseSummary, "total_expenses");
        var netProfit = estimatedProfit - totalExpenses;
        var netMargin = totalRevenue > 0 ? Fix(netProfit / totalRevenue * 100, 1) : 0;

        // 10. Branch breakdown (only the caller's shop)
        var branches = new List<Row>();
        foreach (var shop in q.Rows("SELECT id, name, branch_code, address, phone FROM shops WHERE id=$shop ORDER BY branch_code ASC", noShopScope: true))
            branches.Add(Branch(db, range, (string)shop["id"]!, shop, D(summary, "total_tax"), cashExpenses));

        var ownerMetrics = new Row
        {
            ["grossProfit"] = estimatedProfit, ["grossProfitMargin"] = Fix(profitMargin, 1), ["totalExpenses"] = totalExpenses,
            ["netProfit"] = netProfit, ["netProfitMargin"] = netMargin, ["expenseCategories"] = expenseCategories,
            ["cashierPerformance"] = cashierPerformance, ["terminalPerformance"] = terminalPerformance,
            ["inventoryValuation"] = new Row
            {
                ["totalProducts"] = D(inventory, "total_products"), ["totalCostValue"] = D(inventory, "total_cost_value"),
                ["totalRetailValue"] = D(inventory, "total_retail_value"),
                ["potentialMarginValue"] = Math.Max(0, D(inventory, "total_retail_value") - D(inventory, "total_cost_value")),
                ["lowStockCount"] = D(inventory, "low_stock_count"), ["outOfStockCount"] = D(inventory, "out_of_stock_count")
            },
            ["damageLoss"] = new Row { ["cost"] = D(damageSummary, "damage_cost"), ["quantity"] = D(damageSummary, "damage_qty"), ["events"] = D(damageSummary, "damage_events") },
            ["cashDrawer"] = new Row { ["cashSales"] = cashPayments, ["cashExpenses"] = cashExpenses, ["netCashEstimated"] = netCash },
            ["detailedExpenses"] = detailedExpenses, ["lowStockList"] = lowStockList, ["damageLossList"] = damageLossList,
            ["branchBreakdown"] = branches
        };

        var report = new JsonObject
        {
            ["period"] = range.Period, ["startDate"] = range.Start, ["endDate"] = range.End,
            ["summary"] = Node(new Row
            {
                ["total_orders"] = totalOrders, ["total_revenue"] = totalRevenue, ["total_subtotal"] = D(summary, "total_subtotal"),
                ["total_discount"] = totalDiscount, ["total_tax"] = D(summary, "total_tax"), ["avg_order_value"] = D(summary, "avg_order_value"),
                ["net_revenue"] = netRevenue, ["total_cost"] = totalCost, ["estimated_profit"] = estimatedProfit,
                ["profit_margin_pct"] = Fix(profitMargin, 1), ["total_items_sold"] = D(items, "total_items_sold"),
                ["revenue_growth_pct"] = revenueGrowth, ["orders_growth_pct"] = ordersGrowth,
                ["prev_revenue"] = prevRevenue, ["prev_orders"] = prevOrders
            }),
            ["timeline"] = Node(timeline), ["paymentBreakdown"] = Node(paymentBreakdown), ["topProducts"] = Node(topProducts),
            ["categoryBreakdown"] = Node(categoryRows), ["itemBreakdown"] = Node(itemBreakdown), ["ownerMetrics"] = Node(ownerMetrics),
            ["peakSlot"] = peak == null ? null : Node(peak), ["recentOrders"] = Node(recentOrders), ["branchBreakdown"] = Node(branches)
        };
        return Task.FromResult(report);
    }

    // ------------------------------------------------------------------ timelines
    private static List<Row> HourlyTimeline(Query q)
    {
        var rows = q.Rows($@"SELECT COALESCE(business_hour(created_at), strftime('%H', created_at), substr(created_at, 12, 2)) AS hour_str,
            count(*) AS orders_count, COALESCE((sum(money_cents(total_amount)) / 100.0), 0) AS revenue,
            COALESCE((sum(money_cents(discount_amount)) / 100.0), 0) AS discount
            FROM orders WHERE {Day("created_at")} = $from AND {Completed("")} AND {Shop("shop_id")}
            GROUP BY COALESCE(business_hour(created_at), strftime('%H', created_at), substr(created_at, 12, 2))");
        var hours = new Dictionary<string, Row>();
        foreach (var r in rows)
            if (S(r, "hour_str") is { Length: > 0 } hour)
                hours[hour.PadLeft(2, '0')] = r;
        var recorded = hours.Keys.Select(k => int.TryParse(k, out var n) ? n : (int?)null).Where(n => n != null).Select(n => n!.Value).ToList();
        var first = recorded.Count > 0 ? Math.Min(6, recorded.Min()) : 6;
        var last = recorded.Count > 0 ? Math.Max(22, recorded.Max()) : 22;
        var timeline = new List<Row>();
        for (var hour = first; hour <= last; hour++)
        {
            var key = hour.ToString("00", CultureInfo.InvariantCulture);
            var label = key + ":00";
            var point = Point(label, hours.GetValueOrDefault(key), "orders_count");
            point["hour"] = label;
            timeline.Add(point);
        }
        return timeline;
    }

    private static List<Row> DailyTimeline(Query q, AnalyticsRange range)
    {
        var rows = q.Rows($@"SELECT {Day("created_at")} AS day_date, count(*) AS orders_count,
            COALESCE((sum(money_cents(total_amount)) / 100.0), 0) AS revenue, COALESCE((sum(money_cents(discount_amount)) / 100.0), 0) AS discount
            FROM orders WHERE {Day("created_at")} >= $from AND {Day("created_at")} <= $to AND {Completed("")} AND {Shop("shop_id")}
            GROUP BY {Day("created_at")} ORDER BY day_date ASC");
        var days = rows.Where(r => S(r, "day_date") != null).ToDictionary(r => S(r, "day_date")!, r => r);
        var timeline = new List<Row>();
        var end = DateOnly.ParseExact(range.End, "yyyy-MM-dd", CultureInfo.InvariantCulture);
        for (var date = DateOnly.ParseExact(range.Start, "yyyy-MM-dd", CultureInfo.InvariantCulture); date <= end; date = date.AddDays(1))
        {
            var key = date.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture);
            var label = range.Period switch
            {
                "weekly" => date.ToString("ddd (dd)", CultureInfo.InvariantCulture),
                "monthly" => date.ToString("dd MMM", CultureInfo.InvariantCulture),
                _ => date.ToString("MM-dd", CultureInfo.InvariantCulture)
            };
            var point = Point(label, days.GetValueOrDefault(key), "orders_count");
            point["date"] = key;
            timeline.Add(point);
        }
        return timeline;
    }

    private static Row Point(string label, Row? source, string ordersColumn)
    {
        var orders = source == null ? 0 : D(source, ordersColumn);
        var revenue = source == null ? 0 : D(source, "revenue");
        var discount = source == null ? 0 : D(source, "discount");
        return new Row
        {
            ["label"] = label, ["orders"] = orders, ["revenue"] = revenue, ["discount"] = discount,
            ["avgTicket"] = orders > 0 ? Fix(revenue / orders, 2) : 0
        };
    }

    // ------------------------------------------------------------------ branch
    private Row Branch(SqliteConnection db, AnalyticsRange range, string shopId, Row shop, double totalTax, double cashExpenses)
    {
        var b = new Query(db, range.Start, range.End, shopId);
        static string Mine(string column) => $"({column} = $shop OR ({column} IS NULL AND $shop = '{DefaultShop}'))";
        var summary = b.One($@"SELECT count(*) AS total_orders, COALESCE((sum(money_cents(total_amount)) / 100.0), 0) AS total_revenue,
            COALESCE(avg(total_amount), 0) AS avg_order_value FROM orders
            WHERE {Day("created_at")} >= $from AND {Day("created_at")} <= $to AND {Completed("")} AND {Mine("shop_id")}");
        var cost = D(b.One($@"SELECT COALESCE((sum(money_cents(oi.quantity * COALESCE(oi.cost_price, p.cost_price, 0))) / 100.0), 0) AS total_cost
            FROM order_items oi JOIN orders o ON oi.order_id = o.id LEFT JOIN products p ON oi.product_id = p.id
            WHERE {Day("o.created_at")} >= $from AND {Day("o.created_at")} <= $to AND {Completed("o.")} AND {Mine("o.shop_id")}"), "total_cost");
        var expenses = D(b.One($@"SELECT COALESCE((sum(money_cents(amount)) / 100.0), 0) AS total_expenses FROM expenses
            WHERE {ExpenseDay} >= $from AND {ExpenseDay} <= $to AND {Mine("shop_id")}"), "total_expenses");
        var cashSales = D(b.One($@"SELECT COALESCE((sum(money_cents(p.amount)) / 100.0), 0) AS total_cash
            FROM payments p JOIN orders o ON p.order_id = o.id WHERE UPPER(COALESCE(p.method, 'CASH')) = 'CASH'
              AND {Day("o.created_at")} >= $from AND {Day("o.created_at")} <= $to AND {Completed("o.")} AND {Mine("o.shop_id")}"), "total_cash");
        var inv = b.One($@"SELECT count(p.id) AS total_products,
            COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.cost_price, 0))) / 100.0), 0) AS total_cost_value,
            COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.price, 0))) / 100.0), 0) AS total_retail_value,
            sum(CASE WHEN COALESCE(i.quantity, 0) <= COALESCE(i.min_quantity, 5) AND COALESCE(i.quantity, 0) > 0 THEN 1 ELSE 0 END) AS low_stock_count
            FROM products p LEFT JOIN inventory i ON p.id = i.product_id AND {Mine("i.shop_id")}
            WHERE (p.is_active = 1 OR p.is_active IS NULL) AND {Mine("p.shop_id")}");
        var revenue = D(summary, "total_revenue");
        var grossProfit = revenue - totalTax - cost;
        var netProfit = grossProfit - expenses;
        return new Row
        {
            ["shopId"] = shop["id"], ["shopName"] = shop["name"], ["branchCode"] = shop["branch_code"] ?? "",
            ["address"] = shop["address"], ["phone"] = shop["phone"],
            ["totalOrders"] = D(summary, "total_orders"), ["totalRevenue"] = revenue, ["avgTicket"] = D(summary, "avg_order_value"),
            ["costOfGoods"] = cost, ["grossProfit"] = grossProfit,
            ["grossProfitMargin"] = revenue > 0 ? Fix(grossProfit / revenue * 100, 1) : 0, ["totalExpenses"] = expenses,
            ["netProfit"] = netProfit, ["netProfitMargin"] = revenue > 0 ? Fix(netProfit / revenue * 100, 1) : 0,
            ["cashSales"] = cashSales, ["cashExpenses"] = cashExpenses, ["netCashInDrawer"] = cashSales - cashExpenses,
            ["totalProducts"] = D(inv, "total_products"), ["inventoryCostValue"] = D(inv, "total_cost_value"),
            ["inventoryRetailValue"] = D(inv, "total_retail_value"), ["lowStockCount"] = D(inv, "low_stock_count")
        };
    }

    // ------------------------------------------------------------------ SQLite helpers
    // The desktop registers these three functions on its in-memory database; they are registered
    // here on the connection so the copied SQL runs unchanged.
    private void RegisterFunctions(SqliteConnection db)
    {
        db.CreateFunction("money_cents", (object? value) => Math.Floor(Number(value) * 100 + 0.5));
        db.CreateFunction("business_date", (object? value) => Local(value)?.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture));
        db.CreateFunction("business_hour", (object? value) => Local(value)?.ToString("HH", CultureInfo.InvariantCulture));
    }

    private DateTime? Local(object? value)
    {
        if (value is null or DBNull) return null;
        var text = Convert.ToString(value, CultureInfo.InvariantCulture);
        if (!DateTimeOffset.TryParse(text, CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var utc)) return null;
        return time.Local(utc.UtcDateTime);
    }

    private static double Number(object? value) => value switch
    {
        null or DBNull => 0,
        long l => l,
        double d => d,
        string s when double.TryParse(s, NumberStyles.Float, CultureInfo.InvariantCulture, out var d) => d,
        _ => 0
    };

    private static double D(Row? row, string key) => row == null || !row.TryGetValue(key, out var v) ? 0 : Number(v);
    private static string? S(Row row, string key) => row.TryGetValue(key, out var v) && v != null ? Convert.ToString(v, CultureInfo.InvariantCulture) : null;
    private static double Fix(double value, int decimals) => Math.Round(value, decimals, MidpointRounding.AwayFromZero);

    private static JsonObject ObjectNode(Row row)
    {
        var node = new JsonObject();
        foreach (var (key, value) in row) node[key] = Node(value);
        return node;
    }

    private static JsonNode? Node(object? value) => value switch
    {
        null => null,
        Row row => ObjectNode(row),
        IEnumerable<Row> rows => new JsonArray(rows.Select(Node).ToArray()),
        string s => JsonValue.Create(s),
        long l => JsonValue.Create(l),
        int i => JsonValue.Create(i),
        double d => JsonValue.Create(d),
        _ => JsonValue.Create(Convert.ToString(value, CultureInfo.InvariantCulture))
    };

    private sealed class Query(SqliteConnection db, string from, string to, string shop)
    {
        public List<Row> Rows(string sql, bool noShopScope = false)
        {
            using var cmd = db.CreateCommand();
            cmd.CommandText = sql;
            cmd.Parameters.AddWithValue("$from", from);
            cmd.Parameters.AddWithValue("$to", to);
            cmd.Parameters.AddWithValue("$specific", 1);
            cmd.Parameters.AddWithValue("$shop", shop);
            using var reader = cmd.ExecuteReader();
            var rows = new List<Row>();
            while (reader.Read())
            {
                var row = new Row();
                for (var i = 0; i < reader.FieldCount; i++)
                {
                    var name = reader.GetName(i);
                    object? value = reader.IsDBNull(i) ? null : reader.GetValue(i);
                    if (value != null && MoneyColumns.Contains(name)) value = Number(value);
                    row[name] = value;
                }
                rows.Add(row);
            }
            return rows;
        }

        public Row One(string sql) => Rows(sql).FirstOrDefault() ?? new Row();
    }
}
