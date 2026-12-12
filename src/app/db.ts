import { initDatabase } from '@/core/db'
import { logError } from '@/core/errors/errorLog'
import { modules } from './modules'

/** Gabungkan tabel core + semua modul ke satu database Dexie. */
export function initAppDatabase() {
  initDatabase(modules)
  for (const m of modules) {
    m.onStart?.().catch((error: unknown) => logError(`start:${m.id}`, error))
  }
}
