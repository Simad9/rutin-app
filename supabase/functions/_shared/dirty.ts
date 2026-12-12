// Deteksi bulan yang datanya berubah, dipakai cron sync-sheet dan notion-monthly-recap.
import { admin, getLastSeen } from './supabase.ts'

/** Mundur 1 menit saat cek perubahan: baris yang commit-nya telat tidak terlewat. */
const OVERLAP_MS = 60_000

/**
 * Bulan yang datanya berubah sejak terakhir diproses (berdasarkan server_updated_at).
 * Bulan setelah bulan berjalan dilewati. `newest` = penanda baru (null kalau tidak ada
 * perubahan), disimpan pemanggil setelah semua bulan berhasil ditulis.
 */
export async function dirtyMonths(
  userId: string,
  job: string,
  current: string,
): Promise<{ months: string[]; newest: string | null }> {
  const last = await getLastSeen(userId, job)
  const since = new Date(Date.parse(last) - OVERLAP_MS).toISOString()
  const changed = <T>(table: string, cols: string) =>
    admin
      .from(table)
      .select(`${cols}, server_updated_at`)
      .eq('user_id', userId)
      .gt('server_updated_at', since)
      .then(({ data, error }) => {
        if (error) throw error
        return (data ?? []) as unknown as (T & { server_updated_at: string })[]
      })

  const [entries, items, budgets, holds, payments, categories] = await Promise.all([
    changed<{ date: string }>('journal_entries', 'date'),
    changed<{ entry_id: string }>('expense_items', 'entry_id'),
    changed<{ month: string }>('budget_months', 'month'),
    changed<{ month: string }>('bank_holds', 'month'),
    changed<{ month: string }>('planned_payments', 'month'),
    changed<{ id: string }>('categories', 'id'),
  ])

  const months = new Set<string>()
  for (const e of entries) months.add(e.date.slice(0, 7))
  for (const r of [...budgets, ...holds, ...payments]) months.add(r.month)
  // Kategori berubah (nama/pos): cukup tulis ulang bulan berjalan.
  if (categories.length > 0) months.add(current)
  const entryIds = [...new Set(items.map((i) => i.entry_id))]
  for (let i = 0; i < entryIds.length; i += 100) {
    const { data, error } = await admin
      .from('journal_entries')
      .select('date')
      .in('id', entryIds.slice(i, i + 100))
    if (error) throw error
    for (const e of data ?? []) months.add((e.date as string).slice(0, 7))
  }

  const all = [entries, items, budgets, holds, payments, categories].flat()
  const newest = all.reduce((max, r) => (r.server_updated_at > max ? r.server_updated_at : max), last)
  return {
    months: [...months].filter((m) => m <= current).sort(),
    // Hanya maju kalau benar-benar ada baris yang lebih baru dari penanda lama.
    newest: newest > last ? newest : null,
  }
}
