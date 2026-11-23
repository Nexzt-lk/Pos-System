import type { POSDatabase } from '../../store'
import type { resolveReportRange } from './reportRange'

interface DamageLossRow {
  damage_cost: number
  damage_qty: number
  damage_events: number
}

const damageLossRowSql = `
      SELECT 
        COALESCE(sum(quantity * COALESCE(cost_per_unit, 0)), 0) as damage_cost,
        COALESCE(sum(quantity), 0) as damage_qty,
        count(*) as damage_events
      FROM stock_movements
      WHERE type = 'DAMAGE' 
        AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) >= ? 
        AND COALESCE(business_date(created_at), substr(created_at, 1, 10)) <= ?
        AND (? = 0 OR shop_id = ? OR (shop_id IS NULL AND ? = 'b0000000-0000-0000-0000-000000000001'))
    `

interface Input {
  db: POSDatabase
  startDateStr: ReturnType<typeof resolveReportRange>['startDateStr']
  endDateStr: ReturnType<typeof resolveReportRange>['endDateStr']
  isSpecificShop: boolean
  targetShopId: string
}

export function readDamageSummary({ db, startDateStr, endDateStr, isSpecificShop, targetShopId }: Input) {
  // Damage loss from stock_movements
  const damageLossRow = db.queryOne<DamageLossRow>(
    damageLossRowSql,
    [startDateStr, endDateStr, isSpecificShop ? 1 : 0, targetShopId, targetShopId]
  )

  return { damageLossRow }
}
