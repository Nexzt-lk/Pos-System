import type { POSDatabase } from '../../store'

interface LowStockListRow {
  id: string
  product_name: string
  item_code: string
  category_name: string
  current_stock: number
  min_quantity: number
  cost_price: number
  price: number
  unit: string
  shop_id: string
}

const lowStockListSql = `
      SELECT 
        p.id,
        p.name as product_name,
        COALESCE(p.item_code, '-') as item_code,
        COALESCE(c.name, 'General') as category_name,
        COALESCE(i.quantity, 0) as current_stock,
        COALESCE(i.min_quantity, 5) as min_quantity,
        COALESCE(p.cost_price, 0) as cost_price,
        COALESCE(p.price, 0) as price,
        COALESCE(p.unit, 'pcs') as unit,
        COALESCE(p.shop_id, 'b0000000-0000-0000-0000-000000000001') as shop_id
      FROM products p
      LEFT JOIN inventory i ON p.id = i.product_id AND (? = 0 OR i.shop_id = ? OR (i.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE (p.is_active = 1 OR p.is_active IS NULL)
        AND (? = 0 OR p.shop_id = ? OR (p.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
        AND COALESCE(i.quantity, 0) <= COALESCE(i.min_quantity, 5)
      ORDER BY current_stock ASC
      LIMIT 50
    `

interface Input {
  db: POSDatabase
  isSpecificShop: boolean
  targetShopId: string
}

export function readLowStock({ db, isSpecificShop, targetShopId }: Input) {
  // Critical low stock and out-of-stock items for drill-down
  const lowStockList = db.query<LowStockListRow>(
    lowStockListSql,
    [
      isSpecificShop ? 1 : 0, targetShopId, targetShopId,
      isSpecificShop ? 1 : 0, targetShopId, targetShopId
    ]
  )

  return { lowStockList }
}
