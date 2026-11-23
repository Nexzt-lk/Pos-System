import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface DamageLossListRow {
  id: string
  product_name: string
  quantity: number
  cost_per_unit: number
  total_cost: number
  note: string
  created_at: string
  shop_id: string
}

const damageLossListSql = `
      SELECT 
        sm.id,
        COALESCE(p.name, 'Unknown Item') as product_name,
        sm.quantity,
        COALESCE(sm.cost_per_unit, p.cost_price, 0) as cost_per_unit,
        COALESCE(sm.quantity * COALESCE(sm.cost_per_unit, p.cost_price, 0), 0) as total_cost,
        COALESCE(sm.note, '-') as note,
        sm.created_at,
        COALESCE(sm.shop_id, p.shop_id, 'b0000000-0000-0000-0000-000000000001') as shop_id
      FROM stock_movements sm
      LEFT JOIN products p ON sm.product_id = p.id
      WHERE sm.type = 'DAMAGE'
        AND COALESCE(business_date(sm.created_at), substr(sm.created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(sm.created_at), substr(sm.created_at, 1, 10)) <= ?
        AND (? = 0 OR sm.shop_id = ? OR (sm.shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
      ORDER BY sm.created_at DESC
      LIMIT 50
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readDamageLedger({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // Damage loss details for drill-down
  const damageLossList = db.query<DamageLossListRow>(
    damageLossListSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { damageLossList }
}
