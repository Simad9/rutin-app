import type { BudgetMonth, Category, ExpenseItem, JournalEntry, Pos, PosOverride } from '../db'

export type PosKey = Pos | 'overload'

export const POS_META: Record<PosOverride, { label: string; short: string }> = {
  A: { label: 'Makan & penting', short: 'Makan & penting' },
  B: { label: 'Pengeluaran sedang', short: 'Sedang' },
  C: { label: 'Tidak wajib', short: 'Tidak wajib' },
  overload: { label: 'Overload (cadangan)', short: 'Overload' },
  excluded: { label: 'Tidak dihitung', short: 'Tidak dihitung' },
}

export const POS_ORDER: Pos[] = ['A', 'B', 'C']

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
}

export interface MonthSummary {
  budget: number
  used: number
  rest: number
  pos: Record<PosKey, PosSummary>
  excluded: number
  categoryTotals: Record<PosKey, CategoryTotal[]>
  mealsPerDay: Record<number, number>
  totalPct: number
}

function addTotal(list: CategoryTotal[], key: string, name: string, amount: number) {
  const found = list.find((c) => c.key === key)
  if (found) found.amount += amount
  else list.push({ key, name, amount })
}

export function summarizeMonth(
  budget: BudgetMonth,
  entries: JournalEntry[],
  items: ExpenseItem[],
  categories: Category[],
): MonthSummary {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const dayOf = new Map(entries.map((e) => [e.id, Number(e.date.slice(8, 10))]))
  const raw: Record<PosKey, number> = { A: 0, B: 0, C: 0, overload: 0 }
  const categoryTotals: Record<PosKey, CategoryTotal[]> = { A: [], B: [], C: [], overload: [] }
  const mealsPerDay: Record<number, number> = {}
  let excluded = 0

  for (const item of items) {
    if (item.deleted || !dayOf.has(item.entry_id)) continue
    const category = item.category_id ? byId.get(item.category_id) : undefined
    const pos = effectivePos(item, category)
    if (pos === 'excluded') {
      excluded += item.amount
      continue
    }
    raw[pos] += item.amount
    addTotal(categoryTotals[pos], category?.id ?? '', category?.name ?? 'lainnya', item.amount)
    if (category?.is_daily_meal) {
      const day = dayOf.get(item.entry_id) ?? 0
      mealsPerDay[day] = (mealsPerDay[day] ?? 0) + item.amount
    }
  }

  const allocation = (pos: PosKey) => Math.round((budget.total_budget * posPct(budget, pos)) / 100)
  const bAllocation = allocation('B')
  const bOverflow = Math.max(raw.B - bAllocation, 0)
  const used: Record<PosKey, number> = {
    A: raw.A,
    B: raw.B - bOverflow,
    C: raw.C,
    overload: raw.overload + bOverflow,
  }
  const pos = Object.fromEntries(
    (['A', 'B', 'C', 'overload'] as PosKey[]).map((key) => {
      const alloc = allocation(key)
      return [
        key,
        {
          pos: key,
          pct: posPct(budget, key),
          allocation: alloc,
          used: used[key],
          rest: alloc - used[key],
        },
      ]
    }),
  ) as Record<PosKey, PosSummary>

  for (const list of Object.values(categoryTotals)) list.sort((a, b) => b.amount - a.amount)

  const totalUsed = used.A + used.B + used.C + used.overload
  return {
    budget: budget.total_budget,
    used: totalUsed,
    rest: budget.total_budget - totalUsed,
    pos,
    excluded,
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
}

export function groupChips(items: ExpenseItem[], categories: Category[]): ChipGroup[] {
  const byId = new Map(categories.map((c) => [c.id, c]))
  const groups: ChipGroup[] = []
  for (const item of items) {
    if (item.deleted) continue
    const category = item.category_id ? byId.get(item.category_id) : undefined
    const pos = effectivePos(item, category)
    const key = `${category?.id ?? ''}|${pos}`
    const found = groups.find((g) => g.key === key)
    if (found) {
      found.amount += item.amount
      found.items.push(item)
    } else {
      groups.push({
        key,
        categoryId: category?.id ?? null,
        label: category?.name ?? 'lainnya',
        pos,
        amount: item.amount,
        items: [item],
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

export interface BankSummary {
  totalMoney: number
  holds: number
  afterHolds: number
  planned: number
  cut: number
}

export function summarizeBank(
  totalMoney: number,
  holds: number,
  budget: number,
  planned: number,
): BankSummary {
  return {
    totalMoney,
    holds,
    afterHolds: totalMoney - holds,
    planned,
    cut: totalMoney - budget - planned,
  }
}
