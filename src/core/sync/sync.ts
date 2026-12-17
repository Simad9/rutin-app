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
import { logError } from '@/core/errors/errorLog'
import type { Database } from './database.types'
import { useSyncStatus } from './status'
import { supabase } from './supabase'

const SYNC_INTERVAL_MS = 60 * 1000
/** Jeda setelah perubahan lokal terakhir sebelum dikirim (ketikan beruntun digabung). */
const PUSH_DEBOUNCE_MS = 3000
let pushTimer: number | undefined

/** Mesin sinkron generik: nama tabel datang dari module.ts, jadi di-cast ke nama tabel Supabase. */
type RemoteTable = keyof Database['public']['Tables']
let running: Promise<void> | null = null

const INITIAL_SYNC_TIMEOUT_MS = 8000
let initialSync: Promise<void> | null = null

/**
 * Selesai setelah sinkron pertama saat app dibuka (berhasil, gagal, atau lewat 8 detik).
 * Tunggu ini sebelum membuat data bawaan (kategori, budget bulan), supaya data dari
 * server ditarik dulu dan tidak dobel. Sebelum startSyncLoop dipanggil (misal di test),
 * langsung selesai.
 */
export function whenInitialSync(): Promise<void> {
  return initialSync ?? Promise.resolve()
}

/**
 * Sesi untuk sinkron. Null = belum login: app tetap jalan offline, data hanya di perangkat.
 * Akun tamu (anonim) lama masih boleh mengirim sisa perubahannya sebelum login.
 */
async function ensureSession(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user) return null
  if (!user.is_anonymous) {
    // Data lokal belum milik akun ini: auth.ts sedang menggantinya, jangan kirim apa pun.
    const owner = (await db.meta.get('accountUserId'))?.value
    if (owner !== user.id) return null
  }
  return user.id
}

/**
 * true kalau sudah login tapi data lokal masih milik akun lain/tamu: auth.ts sedang
 * mengganti data dan akan memuat ulang halaman. Jangan buat data bawaan dulu,
 * nanti ikut terkirim sebagai baris dobel.
 */
export async function accountSwitchPending(): Promise<boolean> {
  if (!supabase) return false
  const { data } = await supabase.auth.getSession()
  const user = data.session?.user
  if (!user || user.is_anonymous) return false
  const owner = (await db.meta.get('accountUserId'))?.value
  return owner !== user.id
}

/** Kirim perubahan lokal beberapa detik setelah disimpan, tanpa menunggu interval. */
function schedulePush() {
  window.clearTimeout(pushTimer)
  pushTimer = window.setTimeout(() => void syncNow(), PUSH_DEBOUNCE_MS)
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
    const { error } = await supabase!.from(table as RemoteTable).upsert(payload as never)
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
    const metaKey = `lastPulledServerAt:${table}`
    const last = (await db.meta.get(metaKey))?.value as string | undefined
    // Mundur 1 menit: baris yang commit-nya sedikit telat tidak terlewat.
    // Aman, karena merge di bawah tetap membandingkan updated_at.
    const since = last ? new Date(Date.parse(last) - 60_000).toISOString() : '1970-01-01'
    const { data, error } = await supabase!
      .from(table as RemoteTable)
      .select('*')
      .gt('server_updated_at', since)
      .order('server_updated_at')
    if (error) throw error
    const remote = (data ?? []) as SyncedRow[]
    if (remote.length === 0) continue

    await db.transaction('rw', db.table(table), db.meta, async () => {
      const local = await db.table<SyncedRow, string>(table).bulkGet(remote.map((r) => r.id))
      const newer = remote.filter((r, i) => !local[i] || local[i]!.updated_at <= r.updated_at)
      await db.table(table).bulkPut(newer)
      await db.meta.put({ key: metaKey, value: remote.at(-1)!.server_updated_at })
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
      if (!userId) {
        set({ status: 'local' })
        return
      }
      await push(userId)
      await pull()
      set({ status: 'synced', lastSyncedAt: new Date().toISOString() })
    } catch (e) {
      void logError('sync', e)
      set({ status: 'error', error: e instanceof Error ? e.message : String(e) })
    }
  })().finally(() => {
    running = null
  })
  return running
}

/** Pemicu: buka app, perubahan lokal, event online, kembali fokus, interval 1 menit. */
export function startSyncLoop() {
  db.outbox.hook('creating', () => {
    schedulePush()
  })
  initialSync = Promise.race([
    syncNow(),
    new Promise<void>((resolve) => window.setTimeout(resolve, INITIAL_SYNC_TIMEOUT_MS)),
  ])
  window.addEventListener('online', () => void syncNow())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void syncNow()
  })
  window.setInterval(() => {
    if (document.visibilityState === 'visible') void syncNow()
  }, SYNC_INTERVAL_MS)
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
