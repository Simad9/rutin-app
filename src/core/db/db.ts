import Dexie from 'dexie'
import type { ModuleManifest } from '@/core/module'
import type { AppSettings } from '@/core/settings/types'
import type { ErrorLogItem, MetaItem, OutboxItem, TableSchema } from './types'

/**
 * Naikkan setiap kali skema tabel mana pun (core atau modul) berubah.
 * Dexie butuh nomor versi baru untuk menambah tabel/index.
 */
export const DB_VERSION = 2

/** Tabel bersama milik core. */
export const coreTables = {
  settings: 'id, updated_at',
  outbox: '++seq, table, row_id',
  meta: 'key',
  error_logs: '++id',
} satisfies TableSchema

/** Tabel core yang ikut sinkron ke Supabase. */
export const coreSyncedTables = ['settings'] as const

class RutinDB extends Dexie {
  settings!: Dexie.Table<AppSettings, string>
  outbox!: Dexie.Table<OutboxItem, number>
  meta!: Dexie.Table<MetaItem, string>
  error_logs!: Dexie.Table<ErrorLogItem, number>

  constructor() {
    super('rutin')
  }
}

export const db = new RutinDB()

let registered: ModuleManifest[] | null = null

/**
 * Daftarkan skema: tabel core + gabungan tabel dari semua modul.
 * Dipanggil sekali dari src/app/db.ts sebelum render.
 */
export function initDatabase(modules: ModuleManifest[]) {
  if (registered) return
  const schema: TableSchema = { ...coreTables }
  for (const mod of modules) {
    for (const [name, index] of Object.entries(mod.tables)) {
      if (name in schema) throw new Error(`Tabel "${name}" dipakai lebih dari satu modul`)
      schema[name] = index
    }
  }
  db.version(DB_VERSION).stores(schema)
  registered = modules
}

/** Semua nama tabel yang ikut sinkron dan backup (core + modul terdaftar). */
export function syncedTableNames(): string[] {
  if (!registered) throw new Error('initDatabase() belum dipanggil')
  return [...coreSyncedTables, ...registered.flatMap((m) => m.syncedTables)]
}
