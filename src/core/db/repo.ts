import { db } from './db'
import type { SyncedRow } from './types'

type NewRow<T extends SyncedRow> = Omit<T, keyof SyncedRow> & Partial<SyncedRow>

/**
 * Simpan baris (insert/update) + catat di outbox dalam satu transaksi.
 * Semua tulis dari UI lewat sini supaya pasti ikut sinkron.
 */
export async function saveRow<T extends SyncedRow>(table: string, row: NewRow<T>): Promise<T> {
  const full = {
    ...row,
    id: row.id ?? crypto.randomUUID(),
    user_id: row.user_id ?? null,
    deleted: row.deleted ?? false,
    updated_at: new Date().toISOString(),
  } as T
  await db.transaction('rw', db.table(table), db.outbox, async () => {
    await db.table<T, string>(table).put(full)
    await db.outbox.add({
      table,
      row_id: full.id,
      created_at: full.updated_at,
      attempts: 0,
    })
  })
  return full
}

/** Soft delete: tandai deleted = true lalu sinkron seperti update biasa. */
export async function softDelete(table: string, id: string): Promise<void> {
  const existing = await db.table<SyncedRow, string>(table).get(id)
  if (!existing) return
  await saveRow(table, { ...existing, deleted: true })
}
