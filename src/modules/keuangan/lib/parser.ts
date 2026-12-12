import { z } from 'zod'

export const parsedItemSchema = z.object({
  category: z.string(),
  amount: z.number().int().nonnegative(),
  source_text: z.string(),
})

export type ParsedItem = z.infer<typeof parsedItemSchema>

export interface KeywordMap {
  [category: string]: string[]
}

const NUMBER = /(\d+(?:[.,]\d+)*)\s*(ribu|rb|k|juta|jt)?(?![\p{L}\d])/giu
const CLAUSE_BREAK = /[.;\n]|\bterus\b|\blalu\b|\bkemudian\b/giu
const NOT_MONEY_AFTER =
  /^\s*(jan|feb|mar|apr|mei|jun|jul|agu|agt|sep|okt|nov|des|x\b|kali\b|orang\b|hari\b|jam\b|menit\b)/iu
const NOT_MONEY_BEFORE = /\b(jam|tanggal|tgl|pukul)\s*$/iu
const MEAL_TIMES = ['pagi', 'siang', 'sore', 'malam', 'malamnya', 'siangnya', 'paginya']
const STOP_WORDS = new Set([
  'beli',
  'bayar',
  'isi',
  'terus',
  'lalu',
  'dan',
  'buat',
  'untuk',
  'ke',
  'di',
  'yang',
  'nya',
  'sama',
  'rp',
])

function toRupiah(raw: string, unit: string | undefined): number | null {
  const u = unit?.toLowerCase()
  if (!u && /^\d{1,3}(\.\d{3})+$/.test(raw)) return Number(raw.replace(/\./g, ''))
  const value = Number(raw.replace(/\./g, '').replace(',', '.'))
  if (!Number.isFinite(value)) return null
  if (u === 'juta' || u === 'jt') return Math.round(value * 1_000_000)
  if (!u && value >= 1000) return Math.round(value)
  return Math.round(value * 1000)
}

function normalize(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ')
}

function containsPhrase(haystack: string, phrase: string): number {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(?<![\\p{L}\\d])${escaped}(?![\\p{L}\\d])`, 'giu')
  let last = -1
  for (const m of haystack.matchAll(re)) last = m.index
  return last
}

export function guessCategory(context: string, keywords: KeywordMap): string {
  const text = normalize(context)
  let best: { category: string; end: number; length: number } | null = null
  for (const [category, list] of Object.entries(keywords)) {
    for (const keyword of [category, ...list]) {
      const k = normalize(keyword.trim())
      if (!k) continue
      const at = containsPhrase(text, k)
      if (at < 0) continue
      const end = at + k.length
      if (!best || end > best.end || (end === best.end && k.length > best.length)) {
        best = { category, end, length: k.length }
      }
    }
  }
  if (best) return best.category
  if ('makan' in keywords && !/\bjajan\b/.test(text)) {
    if (MEAL_TIMES.some((w) => containsPhrase(text, w) >= 0)) return 'makan'
  }
  return ''
}

export function keywordFrom(sourceText: string): string {
  const words = normalize(sourceText)
    .replace(NUMBER, ' ')
    .split(/[^\p{L}-]+/u)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w))
  return words.at(-1) ?? ''
}

export function parseJournal(text: string, keywords: KeywordMap): ParsedItem[] {
  const items: ParsedItem[] = []
  let cursor = 0
  for (const match of text.matchAll(NUMBER)) {
    const [whole, raw, unit] = match
    const amount = raw ? toRupiah(raw, unit) : null
    const start = match.index
    const end = start + whole.length
    const notMoney =
      NOT_MONEY_AFTER.test(text.slice(end, end + 8)) || NOT_MONEY_BEFORE.test(text.slice(0, start))
    if (amount === null || amount === 0 || notMoney) {
      cursor = end
      continue
    }
    let context = text.slice(cursor, start)
    let contextStart = cursor
    for (const b of context.matchAll(CLAUSE_BREAK)) {
      const tail = context.slice(b.index + b[0].length)
      if (/\p{L}{2,}/u.test(tail)) contextStart = cursor + b.index + b[0].length
    }
    context = text.slice(contextStart, start)
    const source_text = text
      .slice(contextStart, end)
      .replace(/^[\s,]+/, '')
      .trim()
    items.push({ category: guessCategory(context, keywords), amount, source_text })
    cursor = end
  }
  return items
}

const thousands = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 })

export function formatRibu(amount: number): string {
  return thousands.format(amount / 1000)
}
