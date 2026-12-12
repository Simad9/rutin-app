/**
 * Satu-satunya tempat yang memanggil Supabase (selain client di ./supabase.ts).
 * Alur: dorong outbox (upsert) -> tarik baris yang updated_at > tarikan terakhir.
 * Konflik: updated_at terbaru menang.
 *
 * Status: kerangka. Belum ada: retry dengan backoff, batching besar,
 * debounce 5 detik setelah perubahan terakhir. Lihat docs/tech-stack/tech-stack.md.
 */
import { db, syncedTableNames } from '@/core/db'
import type { SyncedRow } from '@/core/db/types'
import { useSyncStatus } from './status'
import { supabase } from './supabase'

const SYNC_INTERVAL_MS = 5 * 60 * 1000
let running: Promise<void> | null = null

async function ensureSession(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session.user.id
  const { data: signIn, error } = await supabase.auth.signInAnonymously()
  if (error) throw error
  return signIn.user?.id ?? null
}

async function push(userId: string) {
  const items = await db.outbox.orderBy('seq').toArray()
  const byTable = new Map<string, Set<string>>()
  for (const item of items) {
    if (!byTable.has(item.table)) byTable.set(item.table, new Set())
    byTable.get(item.table)!.add(item.row_id)
  }
  for (const [table, ids] of byTable) {
    const rows = (await db.table<SyncedRow, string>(table).bulkGet([...ids])).filter(
      (r): r is SyncedRow => !!r,
    )
    const payload = rows.map((r) => ({ ...r, user_id: r.user_id ?? userId }))
    const { error } = await supabase!.from(table).upsert(payload)
    if (error) throw error
    // isi user_id lokal + hapus item outbox hanya setelah server konfirmasi
    await db.transaction('rw', db.table(table), db.outbox, async () => {
      await db.table(table).bulkPut(payload)
      const seqs = items.filter((i) => i.table === table).map((i) => i.seq!)
      await db.outbox.bulkDelete(seqs)
    })
  }
}

async function pull() {
  for (const table of syncedTableNames()) {
    const metaKey = `lastPulledAt:${table}`
    const since = ((await db.meta.get(metaKey))?.value as string | undefined) ?? '1970-01-01'
    const { data, error } = await supabase!
      .from(table)
      .select('*')
      .gt('updated_at', since)
      .order('updated_at')
    if (error) throw error
    const remote = (data ?? []) as SyncedRow[]
    if (remote.length === 0) continue

    await db.transaction('rw', db.table(table), db.meta, async () => {
      const local = await db.table<SyncedRow, string>(table).bulkGet(remote.map((r) => r.id))
      const newer = remote.filter((r, i) => !local[i] || local[i]!.updated_at <= r.updated_at)
      await db.table(table).bulkPut(newer)
      await db.meta.put({ key: metaKey, value: remote.at(-1)!.updated_at })
    })
  }
}

/** Sinkron sekali. Aman dipanggil berkali-kali; panggilan paralel digabung. */
export function syncNow(): Promise<void> {
  if (running) return running
  const { set } = useSyncStatus.getState()
  running = (async () => {
    if (!supabase || !navigator.onLine) {
      set({ status: 'local' })
      return
    }
    set({ status: 'syncing', error: null })
    try {
      const userId = await ensureSession()
      if (!userId) throw new Error('Sesi Supabase tidak tersedia')
      await push(userId)
      await pull()
      set({ status: 'synced', lastSyncedAt: new Date().toISOString() })
    } catch (e) {
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  })().finally(() => {
    running = null
  })
  return running
}

/** Pemicu: buka app, event online, kembali fokus, interval 5 menit. */
export function startSyncLoop() {
  void syncNow()
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
  window.setInterval(() => void syncNow(), SYNC_INTERVAL_MS)
}

/**
 * Panggil Supabase Edge Function. Dipakai oleh src/core/integrations/.
 * Token rahasia (Apps Script, Notion) hanya ada di Supabase secrets.
 */
export async function invokeEdgeFunction<T>(name: string, body?: unknown): Promise<T> {
  if (!supabase) throw new Error('Supabase belum dikonfigurasi (.env.local)')
  const { data, error } = await supabase.functions.invoke<T>(name, { body: body as object })
  if (error) throw error
  return data as T
}
