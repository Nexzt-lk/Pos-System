import type { POSDatabase } from '../store'
import { toMinor, quantityMillis } from '../../../shared/pricing'
import { normalizeDisplayName } from '../../../shared/textNormalization'
import { getDatabase } from '../database'
import { nextReferenceCode } from '../referenceCode'
import { v4 as uuidv4 } from 'uuid'


import type { ProductRecord, ProductWrite } from '../../../shared/catalog'
export type DBProduct = ProductRecord

export const productRepo = {
  getByShopId: async (shopId?: string, includeInactive = false): Promise<DBProduct[]> => {
    if (!shopId) throw new Error('Shop is required')
    const db = await getDatabase()
    return db.query<DBProduct>(
      'SELECT p.*,c.name AS category_name,c.color AS category_color,COALESCE(i.quantity,0) AS current_stock FROM products p LEFT JOIN categories c ON c.id=p.category_id LEFT JOIN inventory i ON i.product_id=p.id AND (i.shop_id=p.shop_id OR i.shop_id IS NULL) WHERE p.shop_id=? AND (?=1 OR p.is_active=1) ORDER BY c.sort_order,p.name',
      [shopId,includeInactive ? 1 : 0]
    )
  },

  /**
   * Look up product by barcode or item_code for a specific shop/branch.
   */
  getByBarcode: async (shopId: string, barcode: string): Promise<DBProduct | undefined> => {
    const db = await getDatabase()
    if (!shopId) throw new Error('Shop is required')
    return db.queryOne<DBProduct>(
      `
      SELECT 
        p.*,
        c.name as category_name,
        c.color as category_color,
        COALESCE(i.quantity, 0) as current_stock
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN inventory i ON p.id = i.product_id AND (i.shop_id = ? OR i.shop_id IS NULL)
      WHERE (p.barcode = ? OR p.item_code = ?) AND p.is_active = 1
        AND p.shop_id = ?
      LIMIT 1
    `,
      [shopId, barcode, barcode, shopId]
    )
  },

  /**
   * Insert or update a product. Always stores shop_id for branch isolation.
   */
  upsert: async (product: ProductWrite): Promise<DBProduct> => upsertProduct(await getDatabase(), product)
}

function nextItemCode(db: POSDatabase, shopId: string, categoryId: string | null): string {
  const category = categoryId
    ? db.queryOne<{code_prefix: string}>('SELECT code_prefix FROM categories WHERE id=? AND (shop_id=? OR shop_id IS NULL)', [categoryId, shopId])
    : undefined
  const prefix = (category?.code_prefix || 'GEN').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) || 'GEN'
  const stem = prefix + '-'
  const codes = db.query<{item_code: string}>(
    'SELECT item_code FROM products WHERE shop_id=? AND substr(item_code,1,?)=?',
    [shopId, stem.length, stem]
  )
  const next = codes.reduce((max, row) => {
    const suffix = row.item_code.slice(stem.length)
    return /^\d+$/.test(suffix) ? Math.max(max, Number(suffix)) : max
  }, 0) + 1
  return stem + String(next).padStart(4, '0')
}

export function upsertProduct(db: POSDatabase, product: ProductWrite): DBProduct {
    const productId = product.id || uuidv4()
    db.batch(() => {
    const shopId = product.shop_id || product.shopId
    if (!shopId) throw new Error('Shop is required')
    const existing = db.queryOne<DBProduct>('SELECT * FROM products WHERE id=?',[productId])
    if (existing && existing.shop_id !== shopId) throw new Error('Product belongs to another shop')
    if (existing && product.is_active === 0) {
      db.run("UPDATE products SET is_active=0,sync_status='pending',updated_at=? WHERE id=?",[new Date().toISOString(),productId])
      db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('products','UPDATE',?,?,'pending',?)",[productId,JSON.stringify({id:productId,shop_id:shopId,is_active:false}),new Date().toISOString()])
      return
    }
    if (typeof product.name !== 'string' || !product.name.trim()) throw new Error('Product name is required')
    toMinor(Number(product.price))
    if (product.cost_price != null || product.costPrice != null) toMinor(Number(product.cost_price ?? product.costPrice))
    const categoryId = product.category_id || product.categoryId || existing?.category_id || null
    if (categoryId && !db.queryOne('SELECT id FROM categories WHERE id=? AND (shop_id=? OR shop_id IS NULL) AND is_active=1',[categoryId,shopId])) throw new Error('Category unavailable in this shop')
    const itemCode = product.item_code || product.itemCode || existing?.item_code || nextItemCode(db, shopId, categoryId)
    const productCode = existing?.product_code || nextReferenceCode(db, 'product')
    const cleanBarcode = product.barcode ? String(product.barcode).trim() : null
    const conflict = db.queryOne('SELECT id FROM products WHERE shop_id=? AND id<>? AND (item_code=? OR (? IS NOT NULL AND barcode=?))',[shopId,productId,itemCode,cleanBarcode,cleanBarcode])
    if (conflict) throw new Error('Barcode or item code is already used in this shop')
    const targetId = productId
    db.run(
      `
      INSERT INTO products (
        id, category_id, item_code, product_code, name, description, price, cost_price,
        barcode, image_path, unit, track_inventory, is_active, shop_id, updated_at, sync_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), 'pending')
      ON CONFLICT(id) DO UPDATE SET
        category_id = excluded.category_id,
        item_code = excluded.item_code,
        product_code = COALESCE(products.product_code, excluded.product_code),
        name = excluded.name,
        description = excluded.description,
        price = excluded.price,
        cost_price = excluded.cost_price,
        barcode = excluded.barcode,
        image_path = CASE 
          WHEN excluded.image_path IS NOT NULL AND excluded.image_path != '' THEN excluded.image_path 
          ELSE products.image_path 
        END,
        unit = excluded.unit,
        track_inventory = excluded.track_inventory,
        is_active = excluded.is_active,
        shop_id = excluded.shop_id,
        sync_status = 'pending',
        updated_at = datetime('now')
    `,
      [
        targetId,
        categoryId,
        itemCode,
        productCode,
        normalizeDisplayName(product.name),
        product.description || null,
        (Number(product.price) || 0).toFixed(2),
        product.cost_price != null || product.costPrice != null ? Number(product.cost_price ?? product.costPrice).toFixed(2) : null,
        cleanBarcode,
        product.image_path || product.imagePath || null,
        product.unit || 'pcs',
        product.track_inventory ? 1 : 0,
        product.is_active !== undefined ? (product.is_active ? 1 : 0) : 1,
        shopId
      ]
    )

    // Ensure inventory record exists if initialStock or current_stock is provided
    const suppliedStock = Number(product.initialStock ?? product.current_stock ?? product.currentStock ?? 0)
    if (existing && suppliedStock !== 0) throw new Error('Use an inventory operation to change stock')
    const initialQty = existing ? 0 : suppliedStock
    if (initialQty !== 0) quantityMillis(initialQty)
    const minQuantity = product.min_quantity ?? 5
    if (minQuantity !== 0) quantityMillis(minQuantity)
    if (initialQty > 0 || product.track_inventory) {
      db.run(
        `
        INSERT INTO inventory (id, product_id, shop_id, quantity, min_quantity, updated_at)
        VALUES (?, ?, ?, ?, ?, datetime('now'))
        ON CONFLICT(product_id) DO UPDATE SET
          quantity = inventory.quantity,
          shop_id = excluded.shop_id,
          updated_at = datetime('now');
      `,
        ['inv-' + targetId, targetId, shopId, initialQty, minQuantity]
      )
    }

    // Enqueue in sync_queue for automatic cloud sync
    db.run(
      `
      INSERT INTO sync_queue (table_name, operation, record_id, payload, status, created_at)
      VALUES ('products', 'UPSERT', ?, ?, 'pending', datetime('now'))
    `,
      [targetId, JSON.stringify({ ...product, name: normalizeDisplayName(product.name), id: targetId, category_id: categoryId, item_code: itemCode, barcode: cleanBarcode, shop_id: shopId })]
    )

    })
    const saved = db.queryOne<DBProduct>('SELECT p.*,COALESCE(i.quantity,0) AS current_stock FROM products p LEFT JOIN inventory i ON i.product_id=p.id WHERE p.id=?', [productId])
    if (!saved) throw new Error('Product was not saved')
    return saved
  }
