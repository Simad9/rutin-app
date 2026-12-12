/**
 * Catatan error lokal (tabel Dexie `error_logs`). Tidak pernah dikirim ke server.
 * Hanya simpan pesan dan stack trace, jangan simpan teks jurnal atau nominal.
 */
import { db } from '@/core/db'

/** Batas baris supaya tabel tidak tumbuh terus. Yang paling lama dibuang. */
export const MAX_ERROR_LOGS = 200
const MAX_MESSAGE = 300
const MAX_STACK = 2000

export async function logError(source: string, error: unknown): Promise<void> {
  try {
    const err = error instanceof Error ? error : null
    const message = (err?.message ?? String(error)).slice(0, MAX_MESSAGE)
    const stack = err?.stack?.slice(0, MAX_STACK)
    await db.error_logs.add({ at: new Date().toISOString(), source, message, stack })
    const extra = (await db.error_logs.count()) - MAX_ERROR_LOGS
    if (extra > 0) {
      const oldest = await db.error_logs.orderBy('id').limit(extra).primaryKeys()
      await db.error_logs.bulkDelete(oldest)
    }
  } catch {
    // Pencatat error tidak boleh membuat error baru.
  }
}

export function clearErrorLogs() {
  return db.error_logs.clear()
}

/** Tangkap error yang tidak tertangani di mana pun. Dipanggil sekali dari main.tsx. */
export function installErrorHandlers() {
  window.addEventListener('error', (e) => void logError('window', e.error ?? e.message))
  window.addEventListener('unhandledrejection', (e) => void logError('promise', e.reason))
}
