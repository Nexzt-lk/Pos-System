import { analyticsQueries } from './analyticsQueries'
import { getDatabase } from '../database'
import { createSale, nextOrderNumber, SaleInput } from './orderCommands'
import dayjs from 'dayjs'

export const orderRepo = {
  getNextOrderNumber: async (shopId: string, _branchCode: string, terminalId: string): Promise<string> => {
    const db=await getDatabase(); let number=''; db.batch(()=>{number=nextOrderNumber(db,shopId,terminalId||'T1')}); return number
  },
  createOrderTransaction: async (input: SaleInput) => createSale(await getDatabase(), input),

  getDailySummary: async (shopId?: string, dateStr?: string) => {
    const db = await getDatabase()
    const targetDate = dateStr || dayjs().format('YYYY-MM-DD')
    const filterByShop = shopId && shopId !== 'all'

    const summary = db.queryOne(
      `
      SELECT 
        count(*) as total_orders,
        COALESCE(sum(total_amount), 0) as total_revenue,
        COALESCE(sum(discount_amount), 0) as total_discount,
        COALESCE(avg(total_amount), 0) as avg_order_value
      FROM orders
      WHERE substr(created_at, 1, 10) = ? 
        AND (LOWER(status) = 'completed' OR status IS NULL OR status = '')
        AND (? = 0 OR shop_id = ?)
    `,
      [targetDate, filterByShop ? 1 : 0, shopId || '']
    )

    const paymentBreakdown = db.query(
      `
      SELECT p.method, COALESCE(sum(p.amount), 0) as total_amount
      FROM payments p
      JOIN orders o ON p.order_id = o.id
      WHERE substr(o.created_at, 1, 10) = ? 
        AND (LOWER(o.status) = 'completed' OR o.status IS NULL OR o.status = '')
        AND (? = 0 OR o.shop_id = ?)
      GROUP BY p.method
    `,
      [targetDate, filterByShop ? 1 : 0, shopId || '']
    )

    return { summary, paymentBreakdown }
  },

  getByShop: async (shopId?: string, limit: number = 200, dateStr?: string) => {
    const db = await getDatabase()
    const filterByShop = shopId && shopId !== 'all'
    let sql = `SELECT * FROM orders WHERE 1=1`
    const params: any[] = []

    if (dateStr) {
      sql += ` AND substr(created_at, 1, 10) = ?`
      params.push(dateStr)
    }
    if (filterByShop) {
      sql += ` AND (shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))`
      params.push(shopId, shopId)
    }
    sql += ` ORDER BY created_at DESC LIMIT ?`
    params.push(limit)

    const orders = db.query(sql, params)
    return orders.map((o: any) => {
      const items = db.query(`SELECT * FROM order_items WHERE order_id = ?`, [o.id])
      const payments = db.query(`SELECT * FROM payments WHERE order_id = ?`, [o.id])
      return {
        id: o.id,
        localId: o.local_id || o.id,
        orderNo: o.order_no,
        cashierId: o.cashier_id,
        cashierName: o.cashier_name,
        subtotal: o.subtotal,
        discountAmount: o.discount_amount || 0,
        taxAmount: o.tax_amount || 0,
        totalAmount: o.total_amount,
        status: o.status || 'completed',
        createdAt: o.created_at,
        shopId: o.shop_id,
        items: (items || []).map((it: any) => ({
          productName: it.product_name,
          itemCode: it.item_code,
          unitPrice: it.unit_price,
          quantity: it.quantity,
          discount: it.discount || 0,
          subtotal: it.subtotal
        })),
        payments: (payments || []).map((pm: any) => ({
          method: pm.method,
          amount: pm.amount,
          cashGiven: pm.cash_given,
          changeGiven: pm.change_given
        }))
      }
    })
  },

  getAnalytics: analyticsQueries.getAnalytics
}
