// Edge Function `notion-monthly-recap`: buat/perbarui halaman rekap bulanan di Notion,
// format sama dengan "CATATAN BULAN 11 - Save = 2.194.500 ~ Per Bulan 4 Juta".
//
// Mode (body JSON):
// - { mode: "month_close" }  cron harian 00:10 WIB. Hanya bekerja tanggal 1: rekap bulan lalu.
// - { mode: "dirty" }        cron 30 menit. Bulan lalu yang SUDAH punya halaman dan datanya
//                            diedit setelahnya: halamannya diperbarui.
// - { month: "YYYY-MM" }     dari app (tutup bulan manual), untuk user itu saja.
//                            Dari SQL Editor (private.invoke_edge_function): untuk semua owner.
//
// Penempatan: Notion API tidak bisa membuat halaman di dalam toggle. Jadi halaman dibuat
// di bawah halaman wadah (NOTION_RECAP_PARENT_ID), lalu tautan (link_to_page) ditambahkan
// ke toggle tahun "— YYYY —" di halaman utama (NOTION_MAIN_PAGE_ID).
// Idempoten: notion_page_id disimpan di monthly_recaps, jadi dipanggil ulang = diperbarui.
import { dirtyMonths } from '../_shared/dirty.ts'
import { jakartaToday, loadMonth, monthRange, previousMonth, summarize } from '../_shared/month.ts'
import type { MonthData, MonthSummary } from '../_shared/month.ts'
import { type Block, listChildren, notion, plainText, text } from '../_shared/notion.ts'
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

const JOB = 'notion-monthly-recap'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  const caller = await authorize(req)
  if (!caller) return json({ ok: false, error: 'unauthorized' }, 401)
  const body = (await req.json().catch(() => ({}))) as { mode?: string; month?: string }
  const today = jakartaToday()
  const current = today.slice(0, 7)

  if (caller.kind === 'user') {
    const owners = await ownersFor('notion')
    if (!owners.includes(caller.userId)) return json({ ok: false, error: 'not_enabled' }, 403)
    const month = /^\d{4}-\d{2}$/.test(body.month ?? '') ? body.month! : previousMonth(current)
    try {
      const pageId = await writeRecap(caller.userId, month)
      await logJob(JOB, caller.userId, 'ok', `manual ${month}`)
      return json({ ok: true, notion_page_id: pageId })
    } catch (e) {
      await logJob(JOB, caller.userId, 'error', errorMessage(e))
      return json({ ok: false, error: errorMessage(e) }, 500)
    }
  }

  if (body.mode === 'month_close' && !today.endsWith('-01')) return json({ ok: true, skipped: true })

  const results: Record<string, string> = {}
  for (const userId of await ownersFor('notion')) {
    try {
      let months: string[]
      let newest: string | null = null
      if (/^\d{4}-\d{2}$/.test(body.month ?? '')) {
        months = [body.month!]
      } else if (body.mode === 'month_close') {
        months = [previousMonth(current)]
      } else {
        const dirty = await dirtyMonths(userId, JOB, current)
        newest = dirty.newest
        // Hanya bulan yang sudah ditutup DAN sudah punya halaman Notion.
        const closed = dirty.months.filter((m) => m < current)
        const { data, error } = await admin
          .from('monthly_recaps')
          .select('month')
          .eq('user_id', userId)
          .not('notion_page_id', 'is', null)
          .in('month', closed.length ? closed : ['-'])
        if (error) throw error
        months = (data ?? []).map((r) => r.month as string)
      }
      for (const month of months) await writeRecap(userId, month)
      if (newest) await setLastSeen(userId, JOB, newest)
      if (months.length > 0) {
        await logJob(JOB, userId, 'ok', `${body.mode ?? 'month'} ${months.join(',')}`)
      }
      results[userId] = months.join(',') || '-'
    } catch (e) {
      await logJob(JOB, userId, 'error', errorMessage(e))
      results[userId] = 'error'
    }
  }
  return json({ ok: true, results })
})

// ---------------------------------------------------------------------
// Tulis satu rekap
// ---------------------------------------------------------------------

async function writeRecap(userId: string, month: string): Promise<string> {
  const data = await loadMonth(admin, userId, month)
  if (!data.budget) throw new Error(`budget bulan ${month} belum ada`)
  const s = summarize(data)
  const title = recapTitle(month, s)
  const children = recapBlocks(data, s)

  const { data: existing, error } = await admin
    .from('monthly_recaps')
    .select('notion_page_id')
    .eq('user_id', userId)
    .eq('month', month)
    .maybeSingle()
  if (error) throw error

  let pageId = existing?.notion_page_id as string | null | undefined
  if (pageId && !(await pageAlive(pageId))) pageId = null

  if (pageId) {
    await notion('PATCH', `pages/${pageId}`, { properties: { title: { title: [text(title)] } } })
    for (const block of await listChildren(pageId)) await notion('DELETE', `blocks/${block.id}`)
    await notion('PATCH', `blocks/${pageId}/children`, { children })
  } else {
    const parent = Deno.env.get('NOTION_RECAP_PARENT_ID')
    if (!parent) throw new Error('NOTION_RECAP_PARENT_ID belum diisi')
    const page = await notion<{ id: string }>('POST', 'pages', {
      parent: { page_id: parent },
      properties: { title: { title: [text(title)] } },
      children,
    })
    pageId = page.id
    await linkInYearToggle(month.slice(0, 4), pageId)
  }

  const { error: upsertError } = await admin.from('monthly_recaps').upsert({
    user_id: userId,
    month,
    notion_page_id: pageId,
    notion_synced_at: new Date().toISOString(),
  })
  if (upsertError) throw upsertError
  return pageId
}

/** Halaman yang dihapus/diarsipkan user di Notion dianggap tidak ada: dibuat baru. */
async function pageAlive(pageId: string): Promise<boolean> {
  try {
    const page = await notion<{ archived?: boolean; in_trash?: boolean }>('GET', `pages/${pageId}`)
    return !page.archived && !page.in_trash
  } catch {
    return false
  }
}

/** Tambah tautan halaman ke toggle "— YYYY —" di halaman utama. Toggle dibuat kalau belum ada. */
async function linkInYearToggle(year: string, pageId: string) {
  const main = Deno.env.get('NOTION_MAIN_PAGE_ID')
  if (!main) return
  const blocks = await listChildren(main)
  const isYear = (b: Block, y: string) => b.type === 'toggle' && plainText(b).trim() === `— ${y} —`
  let toggle = blocks.find((b) => isYear(b, year))
  if (!toggle) {
    // Sisipkan setelah toggle tahun sebelumnya supaya urutan tetap rapi.
    const prev = blocks.find((b) => isYear(b, String(Number(year) - 1)))
    const res = await notion<{ results: Block[] }>('PATCH', `blocks/${main}/children`, {
      children: [{ type: 'toggle', toggle: { rich_text: [text(`— ${year} —`)] } }],
      ...(prev ? { after: prev.id } : {}),
    })
    toggle = res.results[0]
  }
  await notion('PATCH', `blocks/${toggle.id}/children`, {
    children: [{ type: 'link_to_page', link_to_page: { type: 'page_id', page_id: pageId } }],
  })
}

// ---------------------------------------------------------------------
// Format (mengikuti halaman CATATAN BULAN di Notion)
// ---------------------------------------------------------------------

const rp = (n: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(n)
const cents = (n: number) => Math.round(n * 100) / 100

function recapTitle(month: string, s: MonthSummary): string {
  const perMonth = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 }).format(
    s.budget / 1_000_000,
  )
  return `CATATAN BULAN ${month.slice(5, 7)} - Save = ${rp(s.rest)} ~ Per Bulan ${perMonth} Juta`
}

function para(lines: string[], boldFirst = false): Block {
  const rich = lines.flatMap((line, i) => [
    text(line, boldFirst && i === 0),
    ...(i < lines.length - 1 ? [text('\n')] : []),
  ])
  return { type: 'paragraph', paragraph: { rich_text: rich } }
}

function section(
  heading: string,
  totals: { name: string; amount: number }[],
  used: number,
  allocation: number | null,
): Block[] {
  const list = totals.length ? totals.map((t) => `${t.name} = ${rp(t.amount)}`) : ['-']
  const total =
    allocation === null
      ? `⇒ Total = ${rp(used)}`
      : `⇒ Total = ${rp(used)}, sisa ${rp(allocation)} - ${rp(used)} = ${rp(allocation - used)}`
  return [para([heading], true), para(['+yang udah dipake :', ...list]), para([total])]
}

function recapBlocks(data: MonthData, s: MonthSummary): Block[] {
  const [, last] = monthRange(data.month)
  const [y, m, d] = last.split('-')

  // Saldo bank dan uang aman: nilai saat rekap dibuat (app belum menyimpan riwayat per bulan).
  // Setelah uang aman = total bank - uang aman. Estimasi Pengeluaran Bulanan tetap per bulan:
  // sisa budget = budget - estimasi, sisa bank = total bank - estimasi (minus boleh).
  const banks = data.bankAccounts
  const bankLines = banks.length ? banks.map((b) => `${rp(Number(b.balance))}\t${b.name}`) : ['-']
  const totalBank = cents(banks.reduce((sum, b) => sum + Number(b.balance), 0))
  const fees = banks.filter((b) => Number(b.monthly_admin_fee) > 0)
  const safe = cents(data.bankHolds.reduce((sum, h) => sum + Number(h.amount), 0))
  const estimate = cents(data.plannedPayments.reduce((sum, p) => sum + Number(p.amount), 0))
  const bankBlocks: Block[] = [para(['= Tabungan di bank :'], true), para(bankLines)]
  if (fees.length) {
    bankBlocks.push(
      para([
        '=+= Biaya admin bulanan :',
        ...fees.map((b) => `${b.name} → ${rp(Number(b.monthly_admin_fee))}`),
      ]),
    )
  }
  bankBlocks.push(
    para([
      '=+= Uang aman :',
      ...(data.bankHolds.length
        ? data.bankHolds.map((h) => `${h.label} → ${rp(Number(h.amount))}`)
        : ['-']),
      `⇒ Setelah uang aman = ${rp(totalBank)} - ${rp(safe)} = ${rp(cents(totalBank - safe))}`,
    ]),
    para([
      '=+= Estimasi Pengeluaran Bulanan :',
      ...(data.plannedPayments.length
        ? data.plannedPayments.map((p) => `${p.label} = ${rp(Number(p.amount))}`)
        : ['-']),
      `⇒ Sisa budget = ${rp(s.budget)} - ${rp(estimate)} = ${rp(cents(s.budget - estimate))}`,
      `⇒ Sisa bank = ${rp(totalBank)} - ${rp(estimate)} = ${rp(cents(totalBank - estimate))}`,
    ]),
  )

  const p = s.pos
  const inner: Block[] = [
    ...bankBlocks,
    ...section(
      `=+= Uang Hiburan (TERSIER) ${p.C.pct} % ~ ${rp(p.C.allocation)}`,
      s.categoryTotals.C,
      p.C.used,
      p.C.allocation,
    ),
    ...section(
      `=+= Uang Tabungan (SEKUNDER) ${p.B.pct} % ~ ${rp(p.B.allocation)}`,
      s.categoryTotals.B,
      p.B.used,
      p.B.allocation,
    ),
    ...section(
      `=+= Uang makan/Konsumsi (PRIMER) ${p.A.pct} % ~ ${rp(p.A.allocation)}`,
      s.categoryTotals.A,
      p.A.used,
      p.A.allocation,
    ),
  ]
  inner.push(
    ...section('=+= Uang Gak Dimasukin, Demi Kewarasan', s.excludedTotals, s.excluded, null),
    para([`Save = ${rp(s.budget)} - ${rp(s.used)} = ${rp(s.rest)}`], true),
    para(['Dibuat otomatis oleh Rutin.']),
  )

  return [
    {
      type: 'heading_2',
      heading_2: {
        rich_text: [text(`Catatan rancangan keuangan ${d}/${m}/${y}`)],
        is_toggleable: true,
        children: inner,
      },
    },
  ]
}
