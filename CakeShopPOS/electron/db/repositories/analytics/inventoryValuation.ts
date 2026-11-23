import type { POSDatabase } from '../../store'

interface InventoryValuationRow {
  total_products: number
  total_cost_value: number
  total_retail_value: number
  low_stock_count: number
  out_of_stock_count: number
}

const inventoryValuationSql = `
      SELECT 
        count(p.id) as total_products,
        COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.cost_price, 0))) / 100.0), 0) as total_cost_value,
        COALESCE((sum(money_cents(MAX(COALESCE(i.quantity, 0), 0) * COALESCE(p.price, 0))) / 100.0), 0) as total_retail_value,
        sum(CASE WHEN COALESCE(i.quantity, 0) <= COALESCE(i.min_quantity, 5) AND COALESCE(i.quantity, 0) > 0 THEN 1 ELSE 0 END) as low_stock_count,
        sum(CASE WHEN COALESCE(i.quantity, 0) <= 0 THEN 1 ELSE 0 END) as out_of_stock_count
      FROM products p
      LEFT JOIN inventory i ON p.id = i.product_id AND (? = 0 OR i.shop_id = ? OR (i.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      WHERE (p.is_active = 1 OR p.is_active IS NULL)
        AND (? = 0 OR p.shop_id = ? OR (p.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
    `

interface Input {
  db: POSDatabase
  isSpecificShop: boolean
  targetShopId: string
}

export function readInventoryValuation({ db, isSpecificShop, targetShopId }: Input) {
  // Inventory Valuation & Capital Health
  const inventoryValuation = db.queryOne<InventoryValuationRow>(
    inventoryValuationSql,
    [
      isSpecificShop ? 1 : 0, targetShopId, targetShopId,
      isSpecificShop ? 1 : 0, targetShopId, targetShopId
    ]
  )

  return { inventoryValuation }
}
