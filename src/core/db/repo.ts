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

/** Kunci di tabel meta: id akun pemilik data lokal (diisi src/core/sync/auth.ts). */
const ACCOUNT_KEY = 'accountUserId'

/** updated_at untuk data bawaan: selalu kalah dari perubahan asli di perangkat mana pun. */
export const SEED_UPDATED_AT = '1970-01-01T00:00:00.000Z'

/**
 * UUID tetap dari kunci alami (misal jurnal per tanggal, budget per bulan).
 * Dua perangkat dengan akun yang sama menghasilkan id yang sama, jadi baris
 * yang dibuat terpisah di tiap perangkat menyatu saat sinkron, bukan jadi dobel.
 * Id akun ikut di-hash karena primary key di server berlaku untuk semua user.
 */
export async function stableId(kind: string, key: string): Promise<string> {
  const owner = ((await db.meta.get(ACCOUNT_KEY))?.value as string | undefined) ?? 'local'
  const data = new TextEncoder().encode(`${owner}:${kind}:${key}`)
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', data)).slice(0, 16)
  bytes[6] = (bytes[6]! & 0x0f) | 0x50 // versi 5 (berbasis nama)
  bytes[8] = (bytes[8]! & 0x3f) | 0x80 // varian RFC 4122
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * Simpan data bawaan dengan id tetap kalau belum ada. updated_at sengaja 1970:
 * kalau perangkat lain sudah mengubah baris yang sama, versi itu yang menang
 * (di server lewat trigger sync_guard, di perangkat lewat merge saat tarik data).
 */
export async function seedRow<T extends SyncedRow>(
  table: string,
  row: NewRow<T> & { id: string },
): Promise<T> {
  return db.transaction('rw', db.table(table), db.outbox, async () => {
    const existing = await db.table<T, string>(table).get(row.id)
    if (existing) return existing
    const full = {
      ...row,
      user_id: row.user_id ?? null,
      deleted: false,
      updated_at: SEED_UPDATED_AT,
    } as T
    await db.table<T, string>(table).put(full)
    await db.outbox.add({
      table,
      row_id: full.id,
      created_at: new Date().toISOString(),
      attempts: 0,
    })
    return full
  })
}
