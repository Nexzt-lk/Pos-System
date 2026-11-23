import { toMinor } from '../../../shared/pricing'
import { getDatabase } from '../database'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'

export interface DBExpense {
  id: string
  shop_id?: string
  category?: string
  description: string
  amount: number
  expense_date: string
  linked_product_id?: string
  linked_stock_movement_id?: string
  supplier_id?: string
  supplier_name?: string
  invoice_no?: string
  payment_method?: string
  added_by?: string
  created_at: string
  local_id: string
  sync_status: 'pending' | 'synced' | 'conflict'
}

export interface ExpenseFilterParams {
  shopId?: string
  from?: string
  to?: string
  category?: string
  search?: string
}

export interface ExpenseInput {
  id?: string
  shopId?: string
  category?: string
  description: string
  amount: number
  expenseDate?: string
  linkedProductId?: string
  linkedStockMovementId?: string
  supplierId?: string
  supplierName?: string
  invoiceNo?: string
  paymentMethod?: string
  addedBy?: string
}

function validateExpense(data: ExpenseInput): void {
  if (!data.shopId || typeof data.description !== 'string' || !data.description.trim() || data.description.length > 2000) throw new Error('Shop and expense description are required')
  if (toMinor(data.amount) <= 0) throw new Error('Expense amount must be positive')
  if (data.expenseDate && (!/^\d{4}-\d{2}-\d{2}$/.test(data.expenseDate) || dayjs(data.expenseDate).format('YYYY-MM-DD') !== data.expenseDate)) throw new Error('Invalid expense date')
  if (data.paymentMethod && !['CASH','CARD','TRANSFER'].includes(data.paymentMethod)) throw new Error('Invalid expense payment method')
}
export const expenseRepo = {
  getAll: async (params?: ExpenseFilterParams): Promise<any[]> => {
    const db = await getDatabase()
    if (!params?.shopId) throw new Error('Shop is required')
    let query = `SELECT * FROM expenses WHERE 1=1`
    const sqlParams: any[] = []

    if (params?.shopId) {
      query += ` AND shop_id = ?`
      sqlParams.push(params.shopId)
    }

    if (params?.from) {
      query += ` AND substr(expense_date, 1, 10) >= ?`
      sqlParams.push(params.from)
    }

    if (params?.to) {
      query += ` AND substr(expense_date, 1, 10) <= ?`
      sqlParams.push(params.to)
    }

    if (params?.category && params.category !== 'all') {
      query += ` AND LOWER(category) = LOWER(?)`
      sqlParams.push(params.category)
    }

    if (params?.search && params.search.trim()) {
      const term = `%${params.search.trim()}%`
      query += ` AND (description LIKE ? OR category LIKE ? OR added_by LIKE ? OR supplier_name LIKE ? OR invoice_no LIKE ?)`
      sqlParams.push(term, term, term, term, term)
    }

    query += ` ORDER BY expense_date DESC, created_at DESC`

    const rows = db.query<DBExpense>(query, sqlParams)

    return rows.map((r) => ({
      id: r.id,
      shopId: r.shop_id || 'b0000000-0000-0000-0000-000000000001',
      category: r.category || 'Other',
      description: r.description,
      amount: Number(r.amount) || 0,
      expenseDate: r.expense_date ? r.expense_date.slice(0, 10) : dayjs().format('YYYY-MM-DD'),
      linkedProductId: r.linked_product_id,
      linkedStockMovementId: r.linked_stock_movement_id,
      supplierId: r.supplier_id || null,
      supplierName: r.supplier_name || null,
      invoiceNo: r.invoice_no || null,
      paymentMethod: r.payment_method || 'CASH',
      addedBy: r.added_by || 'Cashier',
      createdAt: r.created_at,
      localId: r.local_id,
      syncStatus: r.sync_status
    }))
  },

  getById: async (id: string, shopId: string): Promise<any | null> => {
    const db = await getDatabase()
    const r = db.queryOne<DBExpense>(`SELECT * FROM expenses WHERE id = ? AND shop_id = ? LIMIT 1`, [id, shopId])
    if (!r) return null

    return {
      id: r.id,
      shopId: r.shop_id || 'b0000000-0000-0000-0000-000000000001',
      category: r.category || 'Other',
      description: r.description,
      amount: Number(r.amount) || 0,
      expenseDate: r.expense_date ? r.expense_date.slice(0, 10) : dayjs().format('YYYY-MM-DD'),
      linkedProductId: r.linked_product_id,
      linkedStockMovementId: r.linked_stock_movement_id,
      supplierId: r.supplier_id || null,
      supplierName: r.supplier_name || null,
      invoiceNo: r.invoice_no || null,
      paymentMethod: r.payment_method || 'CASH',
      addedBy: r.added_by || 'Cashier',
      createdAt: r.created_at,
      localId: r.local_id,
      syncStatus: r.sync_status
    }
  },

  create: async (data: ExpenseInput): Promise<any> => {
    validateExpense(data)
    const db = await getDatabase(), id = uuidv4(), localId = uuidv4()
    db.batch(() => {
      db.run("INSERT INTO expenses (id,shop_id,category,description,amount,expense_date,linked_product_id,linked_stock_movement_id,supplier_id,supplier_name,invoice_no,payment_method,added_by,created_at,local_id,sync_status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,datetime('now'),?,'pending')",
        [id,data.shopId!,data.category||'Other',data.description.trim(),data.amount.toFixed(2),data.expenseDate||dayjs().format('YYYY-MM-DD'),
          data.linkedProductId||null,data.linkedStockMovementId||null,data.supplierId||null,data.supplierName||null,data.invoiceNo||null,data.paymentMethod||'CASH',data.addedBy||null,localId])
      const row = db.queryOne<DBExpense>('SELECT * FROM expenses WHERE id=?',[id])!
      db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('expenses','INSERT',?,?,'pending',datetime('now'))",[id,JSON.stringify(row)])
    })
    return expenseRepo.getById(id,data.shopId!)
  },
  update: async (id: string, data: ExpenseInput): Promise<any> => {
    validateExpense(data)
    const db = await getDatabase()
    db.batch(() => {
      if (!db.queryOne('SELECT id FROM expenses WHERE id=? AND shop_id=?',[id,data.shopId!])) throw new Error('Expense not found in this shop')
      db.run("UPDATE expenses SET category=?,description=?,amount=?,expense_date=?,supplier_id=?,supplier_name=?,invoice_no=?,payment_method=?,sync_status='pending' WHERE id=? AND shop_id=?",
        [data.category||'Other',data.description.trim(),data.amount.toFixed(2),data.expenseDate||dayjs().format('YYYY-MM-DD'),data.supplierId||null,data.supplierName||null,data.invoiceNo||null,data.paymentMethod||'CASH',id,data.shopId!])
      const row = db.queryOne<DBExpense>('SELECT * FROM expenses WHERE id=?',[id])!
      db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('expenses','UPDATE',?,?,'pending',datetime('now'))",[id,JSON.stringify(row)])
    })
    return expenseRepo.getById(id,data.shopId!)
  },
  delete: async (id: string, shopId: string): Promise<void> => {
    const db = await getDatabase()
    db.batch(() => {
      const row = db.queryOne<DBExpense>('SELECT * FROM expenses WHERE id=? AND shop_id=?',[id,shopId])
      if (!row) throw new Error('Expense not found in this shop')
      db.run('DELETE FROM expenses WHERE id=? AND shop_id=?',[id,shopId])
      db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('expenses','DELETE',?,?,'pending',datetime('now'))",[id,JSON.stringify({id,shop_id:shopId,local_id:row.local_id})])
    })
  },

  getSummary: async (params?: ExpenseFilterParams): Promise<any> => {
    const db = await getDatabase()
    if (!params?.shopId) throw new Error('Shop is required')
    let whereClause = `WHERE 1=1`
    const sqlParams: any[] = []

    if (params?.shopId) {
      whereClause += ` AND shop_id = ?`
      sqlParams.push(params.shopId)
    }

    if (params?.from) {
      whereClause += ` AND substr(expense_date, 1, 10) >= ?`
      sqlParams.push(params.from)
    }
    if (params?.to) {
      whereClause += ` AND substr(expense_date, 1, 10) <= ?`
      sqlParams.push(params.to)
    }

    const summaryRow = db.queryOne<{
      total_amount: number
      count: number
      avg_amount: number
      max_amount: number
    }>(
      `
      SELECT 
        COALESCE(sum(amount), 0) as total_amount,
        count(*) as count,
        COALESCE(avg(amount), 0) as avg_amount,
        COALESCE(max(CAST(amount AS NUMERIC)), 0) as max_amount
      FROM expenses
      ${whereClause}
    `,
      sqlParams
    )

    const categoryBreakdown = db.query<{
      category: string
      total: number
      count: number
    }>(
      `
      SELECT 
        COALESCE(category, 'Other') as category,
        COALESCE(sum(amount), 0) as total,
        count(*) as count
      FROM expenses
      ${whereClause}
      GROUP BY COALESCE(category, 'Other')
      ORDER BY total DESC
    `,
      sqlParams
    )

    const todayStr = dayjs().format('YYYY-MM-DD')
    let todayQuery = `SELECT COALESCE(sum(amount), 0) as today_total, count(*) as today_count FROM expenses WHERE substr(expense_date, 1, 10) = ?`
    const todayParams: any[] = [todayStr]
    if (params?.shopId) {
      todayQuery += ` AND shop_id = ?`
      todayParams.push(params.shopId)
    }
    const todayRow = db.queryOne<{ today_total: number; today_count: number }>(todayQuery, todayParams)

    const monthPrefix = dayjs().format('YYYY-MM')
    let monthQuery = `SELECT COALESCE(sum(amount), 0) as month_total FROM expenses WHERE substr(expense_date, 1, 7) = ?`
    const monthParams: any[] = [monthPrefix]
    if (params?.shopId) {
      monthQuery += ` AND shop_id = ?`
      monthParams.push(params.shopId)
    }
    const monthRow = db.queryOne<{ month_total: number }>(monthQuery, monthParams)

    return {
      totalAmount: summaryRow?.total_amount || 0,
      count: summaryRow?.count || 0,
      avgAmount: summaryRow?.avg_amount || 0,
      maxAmount: summaryRow?.max_amount || 0,
      todayTotal: todayRow?.today_total || 0,
      todayCount: todayRow?.today_count || 0,
      monthTotal: monthRow?.month_total || 0,
      categoryBreakdown: categoryBreakdown || []
    }
  }
}
