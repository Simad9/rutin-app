import { initDatabase } from '@/core/db'
import { logError } from '@/core/errors/errorLog'
import { whenInitialSync } from '@/core/sync/sync'
import { modules } from './modules'

/** Gabungkan tabel core + semua modul ke satu database Dexie. */
export function initAppDatabase() {
  initDatabase(modules)
}

/**
 * Jalankan onStart tiap modul (misal membuat data bawaan) setelah sinkron pertama,
 * supaya data dari server ditarik dulu dan data bawaan tidak dibuat dobel.
 * Panggil setelah startSyncLoop().
 */
export async function startModules() {
  await whenInitialSync()
  for (const m of modules) {
    m.onStart?.().catch((error: unknown) => logError(`start:${m.id}`, error))
  }
}
