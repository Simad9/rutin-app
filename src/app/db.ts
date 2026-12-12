import { initDatabase } from '@/core/db'
import { modules } from './modules'

/** Gabungkan tabel core + semua modul ke satu database Dexie. */
export function initAppDatabase() {
  initDatabase(modules)
}
