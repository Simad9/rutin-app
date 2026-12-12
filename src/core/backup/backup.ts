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

function download(content: string, type: string, filename: string) {
  const a = document.createElement('a')
  a.href = URL.createObjectURL(new Blob([content], { type }))
  a.download = filename
  a.click()
  URL.revokeObjectURL(a.href)
}

export async function exportJson() {
  const backup = await buildBackup()
  download(
    JSON.stringify(backup, null, 2),
    'application/json',
    `rutin-backup-${backup.exported_at.slice(0, 10)}.json`,
  )
}

function csvCell(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value ?? '')
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export async function exportCsv() {
  const backup = await buildBackup()
  const lines = ['table,id,updated_at,deleted,data']
  for (const [table, rows] of Object.entries(backup.tables)) {
    for (const row of rows as Record<string, unknown>[]) {
      const { id, updated_at, deleted, ...data } = row
      lines.push([table, id, updated_at, deleted, data].map(csvCell).join(','))
    }
  }
  download(
    `\ufeff${lines.join('\r\n')}`,
    'text/csv',
    `rutin-backup-${backup.exported_at.slice(0, 10)}.csv`,
  )
}

// TODO: importJson (validasi dengan zod, bulkPut + outbox).
