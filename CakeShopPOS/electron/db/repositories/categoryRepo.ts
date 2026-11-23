import { getDatabase } from '../database'
import { v4 as uuidv4 } from 'uuid'
import { normalizeDisplayName } from '../../../shared/textNormalization'
export interface DBCategory {
  id:string;shop_id:string|null;name:string;code_prefix?:string;color:string;icon?:string;sort_order:number;is_active:number;created_at:string
}
interface CategoryInput {
  id?:string;shop_id:string;name?:string;code_prefix?:string;codePrefix?:string;color?:string;icon?:string;sort_order?:number;sortOrder?:number;is_active?:number|boolean
}
export const categoryRepo={
  getByShopId:async(shopId?:string):Promise<DBCategory[]>=>{
    if(!shopId)throw new Error('Shop is required')
    const db=await getDatabase()
    return db.query<DBCategory>('SELECT * FROM categories WHERE is_active=1 AND (shop_id=? OR shop_id IS NULL) ORDER BY sort_order,name',[shopId])
  },
  upsert:async(category:CategoryInput):Promise<void>=>{
    if(!category.shop_id||((category.is_active!==0&&category.is_active!==false)&&(typeof category.name!=='string'||!category.name!.trim()||category.name.length>200)))throw new Error('Shop and category name are required')
    const sort=category.sort_order??category.sortOrder??0
    if(!Number.isSafeInteger(sort)||Math.abs(sort)>100000)throw new Error('Invalid category sort order')
    const db=await getDatabase(),id=category.id||uuidv4()
    db.batch(()=>{
      const existing=db.queryOne<DBCategory>('SELECT * FROM categories WHERE id=?',[id])
      if(existing&&existing.shop_id!==category.shop_id)throw new Error('Shared or other-shop categories cannot be changed here. Create a shop category instead.')
      if(category.is_active===0||category.is_active===false) {
        if(!existing)throw new Error('Category not found')
        db.run('UPDATE categories SET is_active=0 WHERE id=? AND shop_id=?',[id,category.shop_id])
        db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('categories','UPDATE',?,?,'pending',datetime('now'))",[id,JSON.stringify({...existing,is_active:0})])
        return
      }
      db.run("INSERT INTO categories(id,shop_id,name,code_prefix,color,icon,sort_order,is_active,created_at) VALUES (?,?,?,?,?,?,?,?,datetime('now')) ON CONFLICT(id) DO UPDATE SET name=excluded.name,code_prefix=excluded.code_prefix,color=excluded.color,icon=excluded.icon,sort_order=excluded.sort_order,is_active=excluded.is_active",
        [id,category.shop_id,normalizeDisplayName(category.name!),category.code_prefix||category.codePrefix||'CAT',category.color||'#6366f1',category.icon||'cake',sort,1])
      const saved=db.queryOne<DBCategory>('SELECT * FROM categories WHERE id=?',[id])!
      db.run("INSERT INTO sync_queue(table_name,operation,record_id,payload,status,created_at) VALUES ('categories','UPSERT',?,?,'pending',datetime('now'))",[id,JSON.stringify(saved)])
    })
  }
}
