import { saveRow, softDelete } from '@/core/db'
import {
  bankAccounts,
  categories,
  expenseItems,
  journalEntries,
  plannedPayments,
  type BudgetMonth,
  type Category,
  type ExpenseItem,
} from '../db'
import {
  ensureMonth,
  saveBankAccount,
  saveBudget,
  saveCategory,
  saveJournal,
  savePlannedPayment,
} from './actions'
import { monthOf } from './dates'
import type { ImportedDay, SummaryItem, TabunganImport } from './importer'
import { parseJournal } from './parser'

// Menyimpan hasil importer.ts ke Dexie. Aman diulang: hari yang sudah ada isinya
// dilewati, rencana pembayaran/kategori/rekening dicocokkan lewat nama.

export type DayStatus = 'baru' | 'sudah-ada'

export interface DocsPlanDay extends ImportedDay {
  status: DayStatus
  /** Total hasil parser aplikasi untuk teks hari itu. */
  parsedTotal: number
  summaryTotal: number | null
  /** true jika parser menghasilkan total per kategori yang sama dengan ringkasan manual. */
  matches: boolean
}

export interface DocsPlan {
  days: DocsPlanDay[]
  newCategories: string[]
}

const norm = (s: string) => s.trim().toLowerCase()

async function activeCategories(): Promise<Category[]> {
  return (await categories().toArray()).filter((c) => !c.deleted)
}

function totalsBy<T>(list: T[], key: (t: T) => string, amount: (t: T) => number) {
  const map = new Map<string, number>()
  for (const t of list) map.set(key(t), (map.get(key(t)) ?? 0) + amount(t))
  return map
}

function sameTotals(a: Map<string, number>, b: Map<string, number>): boolean {
  if (a.size !== b.size) return false
  for (const [k, v] of a) if (b.get(k) !== v) return false
  return true
}

const sum = (list: { amount: number }[]) => list.reduce((s, i) => s + i.amount, 0)

export async function planDocsImport(days: ImportedDay[]): Promise<DocsPlan> {
  const cats = await activeCategories()
  const keywords = Object.fromEntries(cats.map((c) => [c.name, c.keywords]))
  const known = new Set(cats.map((c) => norm(c.name)))
  const newCategories = new Set<string>()
  const planned: DocsPlanDay[] = []

  for (const day of days) {
    const existing = await journalEntries().where('date').equals(day.date).first()
    const status: DayStatus =
      existing && !existing.deleted && existing.text.trim() ? 'sudah-ada' : 'baru'
    const parsed = parseJournal(day.text, keywords)
    const matches = day.summary
      ? sameTotals(
          totalsBy(
            parsed,
            (p) => p.category,
            (p) => p.amount,
          ),
          totalsBy(
            day.summary,
            (s) => s.category,
            (s) => s.amount,
          ),
        )
      : true
    for (const s of day.summary ?? []) if (!known.has(s.category)) newCategories.add(s.category)
    planned.push({
      ...day,
      status,
      parsedTotal: sum(parsed),
      summaryTotal: day.summary ? sum(day.summary) : null,
      matches,
    })
  }
  return { days: planned, newCategories: [...newCategories] }
}

/**
 * Samakan chip hari itu dengan ringkasan manual (ringkasan = angka yang benar).
 * Item hasil parser disesuaikan nominalnya, kategori yang tidak terbaca ditambah
 * sebagai chip manual, dan item yang tidak ada di ringkasan dihapus (soft delete,
 * jadi tidak muncul lagi saat jurnal diedit).
 */
async function alignToSummary(date: string, summary: SummaryItem[]): Promise<void> {
  const entry = (await journalEntries().where('date').equals(date).toArray()).find(
    (e) => !e.deleted,
  )
  if (!entry) return
  const idByName = new Map((await activeCategories()).map((c) => [norm(c.name), c.id]))
  const items = (await expenseItems().where('entry_id').equals(entry.id).toArray()).filter(
    (i) => !i.deleted,
  )
  const groups = new Map<string, ExpenseItem[]>()
  for (const item of items) {
    const key = item.category_id ?? ''
    groups.set(key, [...(groups.get(key) ?? []), item])
  }

  const wanted = totalsBy(
    summary,
    (s) => idByName.get(s.category) ?? '',
    (s) => s.amount,
  )
  for (const [categoryId, amount] of wanted) {
    const group = groups.get(categoryId) ?? []
    groups.delete(categoryId)
    if (!group.length) {
      await saveRow<ExpenseItem>('expense_items', {
        entry_id: entry.id,
        category_id: categoryId || null,
        pos_override: null,
        amount,
        source_text: '',
      })
      continue
    }
    let rest = amount
    for (const [index, item] of group.entries()) {
      const next = index === group.length - 1 ? rest : Math.min(item.amount, rest)
      rest -= next
      if (next === 0) await softDelete('expense_items', item.id)
      else if (next !== item.amount) {
        await saveRow<ExpenseItem>('expense_items', { ...item, amount: next })
      }
    }
  }
  for (const group of groups.values()) {
    for (const item of group) await softDelete('expense_items', item.id)
  }
}

export interface DocsResult {
  imported: number
  skipped: number
}

export async function applyDocsImport(days: ImportedDay[]): Promise<DocsResult> {
  const plan = await planDocsImport(days)
  for (const name of plan.newCategories) {
    await saveCategory({ name, pos: 'C', is_daily_meal: false, keywords: [name] })
  }
  let imported = 0
  for (const day of plan.days) {
    if (day.status !== 'baru') continue
    await ensureMonth(monthOf(day.date))
    await saveJournal(day.date, day.text)
    if (day.summary) await alignToSummary(day.date, day.summary)
    imported++
  }
  return { imported, skipped: plan.days.length - imported }
}

// ---------------------------------------------------------------------------

export interface TabunganPlan {
  plannedNew: number
  plannedUpdated: number
  categoriesNew: string[]
  banksNew: number
  banksUpdated: number
}

export async function planTabunganImport(t: TabunganImport): Promise<TabunganPlan> {
  const payments = t.month
    ? (await plannedPayments().where('month').equals(t.month).toArray()).filter((p) => !p.deleted)
    : []
  const known = new Set((await activeCategories()).map((c) => norm(c.name)))
  const banks = (await bankAccounts().toArray()).filter((b) => !b.deleted)
  const hasPayment = (name: string) => payments.some((p) => norm(p.name) === norm(name))
  const hasBank = (name: string) => banks.some((b) => norm(b.name) === norm(name))
  return {
    plannedNew: t.planned.filter((p) => !hasPayment(p.name)).length,
    plannedUpdated: t.planned.filter((p) => hasPayment(p.name)).length,
    categoriesNew: [...new Set(t.sectionTwo)].filter((n) => !known.has(n)),
    banksNew: t.banks.filter((b) => !hasBank(b.name)).length,
    banksUpdated: t.banks.filter((b) => hasBank(b.name)).length,
  }
}

export async function applyTabunganImport(t: TabunganImport): Promise<void> {
  if (t.month) {
    const budget = await ensureMonth(t.month)
    const patch: Partial<BudgetMonth> = {}
    if (t.total_budget !== null) patch.total_budget = t.total_budget
    if (t.pos_a_pct !== null) patch.pos_a_pct = t.pos_a_pct
    if (t.pos_b_pct !== null) patch.pos_b_pct = t.pos_b_pct
    if (t.pos_c_pct !== null) patch.pos_c_pct = t.pos_c_pct
    if (t.overload_pct !== null) patch.overload_pct = t.overload_pct
    await saveBudget(budget, patch)

    const payments = (await plannedPayments().where('month').equals(t.month).toArray()).filter(
      (p) => !p.deleted,
    )
    for (const p of t.planned) {
      const existing = payments.find((e) => norm(e.name) === norm(p.name))
      if (existing?.amount === p.amount) continue
      await savePlannedPayment(t.month, { id: existing?.id, name: p.name, amount: p.amount })
    }
  }

  const plan = await planTabunganImport(t)
  for (const name of plan.categoriesNew) {
    await saveCategory({ name, pos: 'B', is_daily_meal: false, keywords: [name] })
  }

  const banks = (await bankAccounts().toArray()).filter((b) => !b.deleted)
  for (const b of t.banks) {
    const existing = banks.find((e) => norm(e.name) === norm(b.name))
    if (existing?.balance === b.balance && existing.monthly_admin_fee === b.monthly_admin_fee)
      continue
    await saveBankAccount({ id: existing?.id, ...b })
  }
}
