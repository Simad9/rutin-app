import { db, DB_VERSION, syncedTableNames } from '@/core/db'

/** Format sama dengan backup mingguan Edge Function `weekly-backup`. */
export interface BackupFile {
  app: 'rutin'
  version: number
  exported_at: string
  tables: Record<string, unknown[]>
}

/** Ekspor semua tabel sinkron dari Dexie, termasuk data yang belum tersinkron. */
export async function buildBackup(): Promise<BackupFile> {
  const tables: Record<string, unknown[]> = {}
  for (const name of syncedTableNames()) {
    tables[name] = await db.table(name).toArray()
  }
  return { app: 'rutin', version: DB_VERSION, exported_at: new Date().toISOString(), tables }
}

export async function exportJson() {
  const backup = await buildBackup()
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `rutin-backup-${backup.exported_at.slice(0, 10)}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}

// TODO: importJson (validasi dengan zod, bulkPut + outbox) dan ekspor CSV.
