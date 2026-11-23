import { app } from 'electron'
import initSqlJs from 'sql.js'
import type { Database } from 'sql.js'
import path from 'path'
import fs from 'fs'
import { migrateCredentials } from '../services/authMigration'
import { migrateDatabase } from './migrations'
import { atomicWrite, acquireDatabaseLease } from './atomicFile'
import { createStore, POSDatabase } from './store'
export type { POSDatabase } from './store'

let initializing: Promise<POSDatabase> | undefined
export const getDatabase = (): Promise<POSDatabase> => initializing ??= initialize()
async function initialize(): Promise<POSDatabase> {
  const SQL = await initSqlJs({locateFile:file=>{
    const candidates=[path.join(process.resourcesPath||'',file),path.join(app.getAppPath(),'node_modules/sql.js/dist',file)]
    return candidates.find(p=>fs.existsSync(p)) ?? file
  }})
  const directory=app.isPackaged?path.join(app.getPath('userData'),'database'):path.resolve(app.getAppPath(),'../database')
  fs.mkdirSync(directory,{recursive:true})
  const dbPath=process.env.NEXZT_DATABASE_PATH?path.resolve(process.env.NEXZT_DATABASE_PATH):path.join(directory,'cakeshop_local.db')
  fs.mkdirSync(path.dirname(dbPath),{recursive:true})
  const release=acquireDatabaseLease(dbPath)
  app.once('will-quit',release)
  try {
    if(fs.existsSync(dbPath+'-wal'))throw new Error('A SQLite WAL file exists. Stop the API and checkpoint the database before opening it with the desktop app.')
    const exists=fs.existsSync(dbPath)
    if(exists && fs.statSync(dbPath).size===0)throw new Error('Existing database is empty or damaged. Restore a verified backup; it has not been overwritten.')
    const raw=new SQL.Database(exists?fs.readFileSync(dbPath):undefined)
    if(exists && raw.exec('PRAGMA integrity_check')[0]?.values[0]?.[0]!=='ok')throw new Error('Database integrity check failed. Original file preserved.')
    if(exists)atomicWrite(dbPath+'.pre-migration.bak',fs.readFileSync(dbPath))
    migrateDatabase(raw)
    if(!exists)seedInitialLocalData(raw)
    migrateCredentials(raw)
    const bytes=raw.export();raw.run('PRAGMA foreign_keys=ON')
    atomicWrite(dbPath,bytes)
    let stamp=fs.statSync(dbPath).mtimeMs
    const persist=(data:Uint8Array)=>{
      if(fs.statSync(dbPath).mtimeMs!==stamp)throw new Error('Database changed outside this application. Restart after resolving the other writer.')
      atomicWrite(dbPath+'.bak',fs.readFileSync(dbPath))
      atomicWrite(dbPath,data)
      stamp=fs.statSync(dbPath).mtimeMs
    }
    return createStore(SQL,raw,dbPath,persist)
  }catch(error){release();throw error}
}
export function seedInitialLocalData(db: Database): void {
  db.run("INSERT OR IGNORE INTO shops(id,name,branch_code,currency,shop_code) VALUES ('b0000000-0000-0000-0000-000000000001','My Shop','B1','LKR','SHP-001')")
  db.run("INSERT OR IGNORE INTO users(id,shop_id,name,email,pin_hash,password_hash,role,user_code) VALUES ('u0000000-0000-0000-0000-000000000001','b0000000-0000-0000-0000-000000000001','Owner','owner@localhost','','','owner','USR-001')")
  db.run("INSERT OR IGNORE INTO categories(id,name,code_prefix) VALUES ('c0000000-0000-0000-0000-000000000001','General','GEN')")
}
