// Edge Function `sync-sheet`: tulis data bulan ke Google Sheets lewat Apps Script.
//
// Mode (body JSON):
// - { mode: "dirty" }        cron 5 menit. Cari bulan yang datanya berubah sejak
//                            terakhir diproses, lalu tulis ulang bulan-bulan itu.
// - { mode: "month_close" }  cron harian 00:05 WIB. Hanya bekerja tanggal 1:
//                            arsipkan bulan lalu + isi Data App dengan bulan baru.
// - { month: "YYYY-MM" }     dari app (tombol "Sinkron sekarang"), untuk user itu saja.
//
// Bulan berjalan ditulis ke tab "Data App", bulan lalu ke "Arsip YYYY-MM".
// Idempoten: setiap tulis menimpa isi tab, jadi dipanggil ulang tidak dobel.
import { callAppsScript } from '../_shared/appsScript.ts'
import { dirtyMonths } from '../_shared/dirty.ts'
import {
  admin,
  authorize,
  corsHeaders,
  errorMessage,
  json,
  logJob,
  ownersFor,
  setLastSeen,
} from '../_shared/supabase.ts'
import { jakartaToday, loadMonth, posLabel, previousMonth, summarize } from '../_shared/month.ts'

const JOB = 'sync-sheet'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const caller = await authorize(req)
  if (!caller) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await req.json().catch(() => ({}))) as { mode?: string; month?: string }
  const today = jakartaToday()
  const current = today.slice(0, 7)

  // Dari app: hanya user pemilik integrasi, hanya bulan yang diminta.
  if (caller.kind === 'user') {
    const owners = await ownersFor('sheets')
    if (!owners.includes(caller.userId)) return json({ ok: false, error: 'not_enabled' }, 403)
    const month = /^\d{4}-\d{2}$/.test(body.month ?? '') ? body.month! : current
    try {
      await writeMonth(caller.userId, month, current)
      await logJob(JOB, caller.userId, 'ok', `manual ${month}`)
      return json({ ok: true })
    } catch (e) {
      await logJob(JOB, caller.userId, 'error', errorMessage(e))
      return json({ ok: false, error: errorMessage(e) }, 500)
    }
  }

  if (body.mode === 'month_close' && !today.endsWith('-01')) return json({ ok: true, skipped: true })

  const results: Record<string, string> = {}
  for (const userId of await ownersFor('sheets')) {
    try {
      const dirty = body.mode === 'month_close' ? null : await dirtyMonths(userId, JOB, current)
      const months = dirty ? dirty.months : [previousMonth(current), current]
      for (const month of months) await writeMonth(userId, month, current)
      // Penanda maju hanya setelah semua bulan berhasil ditulis; kalau gagal, dicoba lagi 5 menit lagi.
      if (dirty?.newest) await setLastSeen(userId, JOB, dirty.newest)
      if (months.length > 0) await logJob(JOB, userId, 'ok', `${body.mode} ${months.join(',')}`)
      results[userId] = months.join(',') || '-'
    } catch (e) {
      await logJob(JOB, userId, 'error', errorMessage(e))
      results[userId] = 'error'
    }
  }
  return json({ ok: true, results })
})

async function writeMonth(userId: string, month: string, current: string) {
  const data = await loadMonth(admin, userId, month)
  const s = summarize(data)
  const byId = new Map(data.categories.map((c) => [c.id, c]))
  const dateOf = new Map(data.entries.map((e) => [e.id, e.date]))

  const rows = data.items
    .filter((i) => dateOf.has(i.entry_id))
    .map((i) => {
      const category = i.category_id ? byId.get(i.category_id) : undefined
      const pos = i.pos_override ?? category?.pos ?? 'C'
      return [
        dateOf.get(i.entry_id)!,
        category?.name ?? 'lainnya',
        posLabel(pos, data.budget),
        Number(i.amount),
        i.source_text,
      ]
    })
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])))

  const cents = (n: number) => Math.round(n * 100) / 100
  const estimate = data.plannedPayments.reduce((sum, p) => sum + Number(p.amount), 0)
  const totalBank = cents(data.bankAccounts.reduce((sum, b) => sum + Number(b.balance), 0))
  const safe = cents(data.bankHolds.reduce((sum, h) => sum + Number(h.amount), 0))

  // Urutan baris ringkasan TETAP (rumus di sheet Tabungan merujuk ke sel ini).
  // Kalau menambah baris, tambahkan di bawah, jangan menyisipkan di tengah.
  const summary: [string, string | number][] = [
    ['bulan', month],
    ['budget', s.budget],
    ['persen_50', s.pos.A.pct],
    ['persen_40', s.pos.B.pct],
    ['persen_10', s.pos.C.pct],
    ['alokasi_50', s.pos.A.allocation],
    ['terpakai_50', s.pos.A.used],
    ['sisa_50', s.pos.A.rest],
    ['alokasi_40', s.pos.B.allocation],
    ['terpakai_40', s.pos.B.used],
    ['sisa_40', s.pos.B.rest],
    ['alokasi_10', s.pos.C.allocation],
    ['terpakai_10', s.pos.C.used],
    ['sisa_10', s.pos.C.rest],
    ['tidak_dihitung', s.excluded],
    ['total_terpakai', s.used],
    ['sisa', s.rest],
    ['diperbarui', new Date().toISOString()],
    // Baris tambahan (v1.9). Selalu tambah di bawah supaya sel lama tidak bergeser.
    ['estimasi_pengeluaran', estimate],
    ['sisa_budget_setelah_estimasi', s.budget - estimate],
    ['total_bank', totalBank],
    ['uang_aman', safe],
    ['setelah_uang_aman', cents(totalBank - safe)],
    ['sisa_bank_setelah_estimasi', cents(totalBank - estimate)],
  ]

  const sheet = month === current ? 'Data App' : `Arsip ${month}`
  await callAppsScript('write_month', { sheet, month, rows, summary, meals: s.mealsPerDay })

  const { error } = await admin
    .from('monthly_recaps')
    .upsert({ user_id: userId, month, sheet_synced_at: new Date().toISOString() })
  if (error) throw error
}
