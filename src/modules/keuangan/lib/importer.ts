// Membaca data lama dari Google Docs "Track Keungan - NOW" (unduh sebagai .txt)
// dan sheet "Tabungan" di Kalkulator Tabungan (unduh sebagai .csv).
// Fungsi di sini murni (tanpa Dexie) supaya mudah dites dengan data palsu.

const MONTHS: Record<string, number> = {
  januari: 1,
  februari: 2,
  maret: 3,
  april: 4,
  mei: 5,
  juni: 6,
  juli: 7,
  agustus: 8,
  september: 9,
  oktober: 10,
  november: 11,
  desember: 12,
}

export interface SummaryItem {
  category: string
  amount: number // rupiah
}

export interface ImportedDay {
  date: string // yyyy-MM-dd
  text: string
  /** Ringkasan manual "(makan 32 - jajan 5)". null jika hari itu tidak punya ringkasan. */
  summary: SummaryItem[] | null
}

const MONTH_HEADER = /bulan\s+(\p{L}+)/iu
const DATE_LINE = /^(\d{1,2})\/(\d{1,2}|xx)\/(\d{4})$/i
const SUMMARY_LINE = /^\((.*)\)$/
const SUMMARY_PART = /^(.+?)\s+(\d+(?:[.,]\d+)?)\s*(ribu|rb|k|juta|jt)?$/iu
const DAY_NAME = /^(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu)\b[\s,.]*/iu

const pad = (n: number) => String(n).padStart(2, '0')

/** "32" -> 32000, "5,5" -> 5500, "1 jt" -> 1000000. Angka ringkasan selalu dalam ribuan. */
function ribu(raw: string, unit: string | undefined): number {
  const value = Number(raw.replace(',', '.'))
  const u = unit?.toLowerCase()
  return Math.round(value * (u === 'juta' || u === 'jt' ? 1_000_000 : 1000))
}

export function parseSummary(inner: string): SummaryItem[] | null {
  const items: SummaryItem[] = []
  // Pemisah " - " (dengan spasi), supaya "barang-barang" tidak terpotong.
  for (const part of inner.split(/\s+-\s+/)) {
    const m = SUMMARY_PART.exec(part.trim())
    if (!m?.[1] || !m[2]) return null
    items.push({ category: m[1].trim().toLowerCase(), amount: ribu(m[2], m[3]) })
  }
  return items.length ? items : null
}

/** Isi jurnal tanpa nama hari. Kosong berarti hari itu belum ditulis. */
function hasContent(text: string): boolean {
  return /\p{L}/u.test(text.replace(DAY_NAME, ''))
}

export function parseDocsJournal(raw: string): ImportedDay[] {
  const days: ImportedDay[] = []
  let month: number | null = null
  let current: { date: string; lines: string[]; summary: SummaryItem[] | null } | null = null

  const flush = () => {
    if (!current) return
    const text = current.lines.join('\n').trim()
    if (hasContent(text) || current.summary) {
      days.push({ date: current.date, text, summary: current.summary })
    }
    current = null
  }

  for (const rawLine of raw.replace(/\r/g, '').split('\n')) {
    const line = rawLine.replace(/\u00a0/g, ' ').trim()
    if (!line) continue

    const headerMonth = MONTHS[MONTH_HEADER.exec(line)?.[1]?.toLowerCase() ?? '']
    if (headerMonth && line.length < 40) {
      flush()
      month = headerMonth
      continue
    }

    const date = DATE_LINE.exec(line)
    if (date) {
      flush()
      const [, dd = '', mm = '', yyyy = ''] = date
      const m = mm.toLowerCase() === 'xx' ? month : Number(mm)
      if (!m) continue // bulan tidak diketahui: lewati sampai ada judul bulan
      current = { date: `${yyyy}-${pad(m)}-${pad(Number(dd))}`, lines: [], summary: null }
      continue
    }

    if (!current) continue
    const summary = SUMMARY_LINE.exec(line)
    const parsed = summary?.[1] !== undefined ? parseSummary(summary[1]) : null
    if (parsed) current.summary = [...(current.summary ?? []), ...parsed]
    else current.lines.push(line)
  }
  flush()
  return days
}

// ---------------------------------------------------------------------------
// Sheet Tabungan (CSV)

export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let quoted = false
  const src = text.replace(/^\ufeff/, '')
  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (quoted) {
      if (ch === '"' && src[i + 1] === '"') {
        cell += '"'
        i++
      } else if (ch === '"') quoted = false
      else cell += ch
    } else if (ch === '"') quoted = true
    else if (ch === ',') {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && src[i + 1] === '\n') i++
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else cell += ch
  }
  if (cell || row.length) {
    row.push(cell)
    rows.push(row)
  }
  return rows
}

/** "1.509.285,88" / "Rp4.090.000" / "-2.288.539,12" -> rupiah bulat. null jika bukan angka. */
export function parseIdNumber(raw: string | undefined): number | null {
  const s = (raw ?? '').replace(/rp/i, '').replace(/\s/g, '')
  if (!/^-?[\d.]+(,\d+)?$/.test(s)) return null
  const value = Number(s.replace(/\./g, '').replace(',', '.'))
  return Number.isFinite(value) ? Math.round(value) : null
}

function parsePct(raw: string | undefined): number | null {
  const m = /^(\d+(?:[.,]\d+)?)\s*%$/.exec((raw ?? '').trim())
  return m?.[1] ? Number(m[1].replace(',', '.')) : null
}

export interface TabunganImport {
  month: string | null // yyyy-MM, dari tanggal di baris pertama sheet
  total_budget: number | null
  pos_a_pct: number | null
  pos_b_pct: number | null
  pos_c_pct: number | null
  overload_pct: number | null
  planned: { name: string; amount: number }[]
  sectionTwo: string[]
  banks: { name: string; balance: number; monthly_admin_fee: number }[]
  warnings: string[]
}

/** Nama rekening di sheet berupa gambar, jadi diisi dari PRD. Bisa diganti di Saldo bank. */
export const BANK_NAMES = ['BCA', 'BSI']

export function parseTabunganCsv(csv: string): TabunganImport {
  const grid = parseCsv(csv).map((r) => r.map((c) => c.trim()))
  const at = (r: number, c: number) => grid[r]?.[c] ?? ''
  const find = (re: RegExp): [number, number] | null => {
    for (let r = 0; r < grid.length; r++) {
      const c = grid[r]?.findIndex((v) => re.test(v)) ?? -1
      if (c >= 0) return [r, c]
    }
    return null
  }
  const warnings: string[] = []
  const result: TabunganImport = {
    month: null,
    total_budget: null,
    pos_a_pct: null,
    pos_b_pct: null,
    pos_c_pct: null,
    overload_pct: null,
    planned: [],
    sectionTwo: [],
    banks: [],
    warnings,
  }

  const dateCell = find(/^\d{1,2}\/\d{1,2}\/\d{4}$/)
  if (dateCell) {
    const [, mm, yyyy] = at(...dateCell).split('/')
    result.month = `${yyyy}-${pad(Number(mm))}`
  } else warnings.push('Bulan sheet tidak ditemukan.')

  const budget = find(/^TABUNGAN PER BULAN/i)
  if (budget) {
    const row = grid[budget[0]] ?? []
    result.total_budget =
      row
        .slice(budget[1] + 1)
        .map(parseIdNumber)
        .find((n) => n !== null) ?? null
  }
  if (result.total_budget === null) warnings.push('Budget bulanan tidak ditemukan.')

  // Baris pos di kolom A, urut seperti di sheet: 10% (pos C), 40% (pos B), 50% (pos A).
  const posRows = grid
    .map((row, r) => ({ r, pct: parsePct(row[0]) }))
    .filter((p): p is { r: number; pct: number } => p.pct !== null)
  const [rowC, rowB, rowA] = posRows
  if (posRows.length === 3 && rowA && rowB && rowC) {
    result.pos_c_pct = rowC.pct
    result.pos_b_pct = rowB.pct
    result.pos_a_pct = rowA.pct
  } else warnings.push('Persentase pos tidak lengkap.')

  const overload = find(/^Overload/i)
  if (overload) result.overload_pct = parsePct(at(overload[0] + 1, overload[1]))

  const planned = find(/^Rencana Pemakaian/i)
  if (planned) {
    for (let r = planned[0] + 1; r < grid.length; r++) {
      const name = at(r, planned[1])
      const amount = parseIdNumber(at(r, planned[1] + 1))
      if (!name || amount === null) break
      result.planned.push({ name, amount })
    }
  }

  const section = find(/^List Untuk Bagian/i)
  if (section) {
    for (let r = section[0] + 1; r < grid.length; r++) {
      const names = [0, 1, 2].map((d) => at(r, section[1] + d)).filter(Boolean)
      if (!names.length) break
      result.sectionTwo.push(...names.map((n) => n.toLowerCase()))
    }
  }

  // Saldo dua rekening ada di kolom D baris pos 10% dan baris di bawahnya,
  // saldo setelah potong admin 3 baris di bawahnya. Dicek dengan "Total Uang".
  const total = find(/^Total Uang$/i)
  if (rowC && total) {
    const r = rowC.r
    const col = 3
    const balances = [at(r, col), at(r + 1, col)].map(parseIdNumber)
    const afterAdmin = [at(r + 3, col), at(r + 4, col)].map(parseIdNumber)
    const totalUang = parseIdNumber(at(total[0], total[1] + 1))
    const valid = balances.filter((b): b is number => b !== null)
    if (
      valid.length === BANK_NAMES.length &&
      totalUang !== null &&
      Math.abs(valid.reduce((a, b) => a + b, 0) - totalUang) <= 1
    ) {
      result.banks = valid.map((balance, i) => {
        const after = afterAdmin[i] ?? null
        const fee = after !== null && after <= balance ? balance - after : 0
        return { name: BANK_NAMES[i] ?? `Rekening ${i + 1}`, balance, monthly_admin_fee: fee }
      })
    } else warnings.push('Saldo bank tidak cocok dengan Total Uang, dilewati.')
  }

  return result
}
