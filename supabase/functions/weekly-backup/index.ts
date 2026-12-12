// Edge Function `weekly-backup`: ekspor semua tabel milik user ke JSON, lalu
// simpan ke Google Drive (folder "Rutin Backup") lewat Apps Script.
// Dipanggil pg_cron setiap Minggu 02:00 WIB. Bisa juga dipanggil dari app (user itu saja).
//
// Format file sama dengan ekspor manual di app (src/core/backup/backup.ts),
// jadi bisa dipakai untuk restore/import. Termasuk baris deleted (soft delete).
import { callAppsScript } from '../_shared/appsScript.ts'
import { jakartaToday } from '../_shared/month.ts'
import {
  admin,
  authorize,
  corsHeaders,
  errorMessage,
  json,
  logJob,
  ownersFor,
} from '../_shared/supabase.ts'

const JOB = 'weekly-backup'
/** Versi format backup. Samakan dengan DB_VERSION di src/core/db/db.ts saat skema berubah. */
const BACKUP_VERSION = 2
/** Tabel yang ikut sinkron (core + modul keuangan). Tambah di sini saat ada modul baru. */
const TABLES = [
  'settings',
  'budget_months',
  'categories',
  'journal_entries',
  'expense_items',
  'bank_accounts',
  'bank_holds',
  'planned_payments',
]
const PAGE = 1000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const caller = await authorize(req)
  if (!caller) return json({ ok: false, error: 'unauthorized' }, 401)

  const owners = await ownersFor('backup')
  const users = caller.kind === 'cron' ? owners : owners.filter((id) => id === caller.userId)
  if (caller.kind === 'user' && users.length === 0) {
    return json({ ok: false, error: 'not_enabled' }, 403)
  }

  const results: Record<string, string> = {}
  for (const userId of users) {
    try {
      const file = await backupUser(userId)
      await logJob(JOB, userId, 'ok', file)
      results[userId] = file
    } catch (e) {
      await logJob(JOB, userId, 'error', errorMessage(e))
      results[userId] = 'error'
    }
  }
  return json({ ok: true, results })
})

async function backupUser(userId: string): Promise<string> {
  const tables: Record<string, unknown[]> = {}
  for (const table of TABLES) {
    const rows: unknown[] = []
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await admin
        .from(table)
        .select('*')
        .eq('user_id', userId)
        .order('id')
        .range(from, from + PAGE - 1)
      if (error) throw error
      rows.push(...(data ?? []))
      if (!data || data.length < PAGE) break
    }
    tables[table] = rows
  }

  const exportedAt = new Date().toISOString()
  const filename = `rutin-backup-${jakartaToday()}.json`
  const content = JSON.stringify({ app: 'rutin', version: BACKUP_VERSION, exported_at: exportedAt, tables })
  await callAppsScript('backup', { filename, content, keep: 8 })
  return filename
}
