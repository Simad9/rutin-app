import { keywordFrom } from './parser'
import type { BudgetMonth, Category, ExpenseItem, JournalEntry, Pos, PosOverride } from '../db'

export type PosKey = Pos | 'overload'

export const POS_META: Record<PosOverride, { label: string; short: string }> = {
  A: { label: 'Makan & penting', short: 'Makan & penting' },
  B: { label: 'Pengeluaran sedang', short: 'Sedang' },
  C: { label: 'Tidak wajib', short: 'Tidak wajib' },
  overload: { label: 'Overload', short: 'Overload' },
  excluded: { label: 'Tidak dihitung', short: 'Tidak dihitung' },
}

export const POS_ORDER: Pos[] = ['A', 'B', 'C']

export const POS_B_ROW_LIMIT = 15

export const OVERLOAD_KEY = 'overload'

export function posPct(budget: BudgetMonth, pos: PosKey): number {
  if (pos === 'A') return budget.pos_a_pct
  if (pos === 'B') return budget.pos_b_pct
  if (pos === 'C') return budget.pos_c_pct
  return budget.overload_pct
}

export function effectivePos(item: ExpenseItem, category: Category | undefined): PosOverride {
  return item.pos_override ?? category?.pos ?? 'C'
}

export interface PosSummary {
  pos: PosKey
  pct: number
  allocation: number
  used: number
  rest: number
}

export interface CategoryTotal {
  key: string
  name: string
  amount: number
  items: ExpenseItem[]
}

export interface MonthSummary {
  budget: number
  used: number
  rest: number
  pos: Record<Pos, PosSummary>
  excluded: number
  excludedItems: ExpenseItem[]
  categoryTotals: Record<Pos, CategoryTotal[]>
  mealsPerDay: Record<number, number>
  totalPct: number
}

function addTotal(list: CategoryTotal[], key: string, name: string, item: ExpenseItem) {
  const found = list.find((c) => c.key === key)
  if (found) {
    found.amount += item.amount
    found.items.push(item)
  } else list.push({ key, name, amount: item.amount, items: [item] })
}

function isOverflow(list: CategoryTotal[], key: string) {
  if (list.some((c) => c.key === key)) return false
  return list.filter((c) => c.key !== OVERLOAD_KEY).length >= POS_B_ROW_LIMIT
}

export function summarizeMonth(
  budget: BudgetMonth,
  entries: JournalEntry[],
  items: ExpenseItem[],
  categories: Category[],
): MonthSummary {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const dateOf = new Map(entries.map((e) => [e.id, e.date]))
  const used: Record<Pos, number> = { A: 0, B: 0, C: 0 }
  const categoryTotals: Record<Pos, CategoryTotal[]> = { A: [], B: [], C: [] }
  const mealsPerDay: Record<number, number> = {}
  let excluded = 0
  const excludedItems: ExpenseItem[] = []
  const ordered = items
    .filter((item) => !item.deleted && dateOf.has(item.entry_id))
    .sort((a, b) => (dateOf.get(a.entry_id) ?? '').localeCompare(dateOf.get(b.entry_id) ?? ''))

  for (const item of ordered) {
    const category = item.category_id ? byId.get(item.category_id) : undefined
    const pos = effectivePos(item, category)
    if (pos === 'excluded') {
      excluded += item.amount
      excludedItems.push(item)
      continue
    }
    const target: Pos = pos === 'overload' ? 'B' : pos
    const list = categoryTotals[target]
    const key = category?.id ?? ''
    const overflow = pos === 'overload' || (target === 'B' && isOverflow(list, key))
    used[target] += item.amount
    addTotal(
      list,
      overflow ? OVERLOAD_KEY : key,
      overflow ? POS_META.overload.label : (category?.name ?? 'lainnya'),
      item,
    )
    if (category?.is_daily_meal) {
      const day = Number(dateOf.get(item.entry_id)?.slice(8, 10) ?? 0)
      mealsPerDay[day] = (mealsPerDay[day] ?? 0) + item.amount
    }
  }

  const pos = Object.fromEntries(
    POS_ORDER.map((key) => {
      const allocation = Math.round((budget.total_budget * posPct(budget, key)) / 100)
      return [
        key,
        {
          pos: key,
          pct: posPct(budget, key),
          allocation,
          used: used[key],
          rest: allocation - used[key],
        },
      ]
    }),
  ) as Record<Pos, PosSummary>

  for (const list of Object.values(categoryTotals)) {
    list.sort(
      (a, b) =>
        Number(a.key === OVERLOAD_KEY) - Number(b.key === OVERLOAD_KEY) || b.amount - a.amount,
    )
  }

  const totalUsed = used.A + used.B + used.C
  return {
    budget: budget.total_budget,
    used: totalUsed,
    rest: budget.total_budget - totalUsed,
    pos,
    excluded,
    excludedItems,
    categoryTotals,
    mealsPerDay,
    totalPct: budget.pos_a_pct + budget.pos_b_pct + budget.pos_c_pct,
  }
}

export interface ChipGroup {
  key: string
  categoryId: string | null
  label: string
  pos: PosOverride
  amount: number
  items: ExpenseItem[]
  unknown: boolean
}

export function groupChips(items: ExpenseItem[], categories: Category[]): ChipGroup[] {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const groups: ChipGroup[] = []
  for (const item of items) {
    if (item.deleted) continue
    const category = item.category_id ? byId.get(item.category_id) : undefined
    const pos = effectivePos(item, category)
    const word = category ? '' : keywordFrom(item.source_text)
    const key = `${category?.id ?? `?${word}`}|${pos}`
    const found = groups.find((g) => g.key === key)
    if (found) {
      found.amount += item.amount
      found.items.push(item)
    } else {
      groups.push({
        key,
        categoryId: category?.id ?? null,
        label: category?.name ?? (word || 'lainnya'),
        pos,
        amount: item.amount,
        items: [item],
        unknown: !category,
      })
    }
  }
  return groups
}

export function entryTotal(items: ExpenseItem[], categories: Category[]): number {
  return groupChips(items, categories)
    .filter((g) => g.pos !== 'excluded')
    .reduce((sum, g) => sum + g.amount, 0)
}

export interface PsychReserve {
  amount: number
  /** Sisa uang setelah biaya admin dikurangi nominal uang psikologi ini. */
  remaining: number
}

export interface BankSummary {
  totalMoney: number
  adminFees: number
  /** Total uang setelah dipotong biaya admin semua rekening. */
  afterAdmin: number
  /** Satu permisalan per nominal uang psikologi, dihitung terpisah (tidak dijumlah). */
  reserves: PsychReserve[]
}

export const roundCents = (value: number) => Math.round(value * 100) / 100

export function summarizeBank(
  accounts: { balance: number; monthly_admin_fee: number }[],
  reserves: number[],
): BankSummary {
  const totalMoney = roundCents(accounts.reduce((s, a) => s + a.balance, 0))
  const adminFees = roundCents(accounts.reduce((s, a) => s + a.monthly_admin_fee, 0))
  const afterAdmin = roundCents(totalMoney - adminFees)
  return {
    totalMoney,
    adminFees,
    afterAdmin,
    reserves: [...reserves]
      .sort((a, b) => a - b)
      .map((amount) => ({ amount, remaining: roundCents(afterAdmin - amount) })),
  }
}
