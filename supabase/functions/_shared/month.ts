// Hitungan bulanan di server. Logika summarize() SALINAN dari
// src/modules/keuangan/lib/budget.ts (summarizeMonth). Kalau aturan pos,
// Overload, atau "Tidak dihitung" berubah di app, ubah juga di sini.
import type { SupabaseClient } from 'npm:@supabase/supabase-js@2'

export type Pos = 'A' | 'B' | 'C'
export type PosOverride = Pos | 'overload' | 'excluded'

export interface BudgetMonth {
  id: string
  month: string
  total_budget: number
  pos_a_pct: number
  pos_b_pct: number
  pos_c_pct: number
  overload_pct: number
  updated_at: string
}
export interface Category {
  id: string
  name: string
  pos: Pos
  is_daily_meal: boolean
}
export interface JournalEntry {
  id: string
  date: string
}
export interface ExpenseItem {
  id: string
  entry_id: string
  category_id: string | null
  pos_override: PosOverride | null
  amount: number
  source_text: string
}
export interface BankAccount {
  name: string
  balance: number
  monthly_admin_fee: number
}
export interface NamedAmount {
  label: string
  amount: number
}

export interface MonthData {
  month: string
  budget: BudgetMonth | null
  entries: JournalEntry[]
  items: ExpenseItem[]
  categories: Category[]
  bankAccounts: BankAccount[]
  bankHolds: NamedAmount[]
  plannedPayments: NamedAmount[]
}

// ---------------------------------------------------------------------
// Tanggal (Asia/Jakarta)
// ---------------------------------------------------------------------

/** Tanggal hari ini di Asia/Jakarta, format yyyy-MM-dd. */
export function jakartaToday(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(new Date())
}

export function previousMonth(month: string): string {
  const [y, m] = month.split('-').map(Number)
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, '0')}`
}

export function monthRange(month: string): [string, string] {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate()
  return [`${month}-01`, `${month}-${String(last).padStart(2, '0')}`]
}

// ---------------------------------------------------------------------
// Ambil data satu bulan milik satu user (baris deleted dibuang)
// ---------------------------------------------------------------------

export async function loadMonth(
  db: SupabaseClient,
  userId: string,
  month: string,
): Promise<MonthData> {
  const [from, to] = monthRange(month)
  const [budgets, entries, categories, banks, holds, payments] = await Promise.all([
    db.from('budget_months').select('*').eq('user_id', userId).eq('month', month).eq('deleted', false),
    db
      .from('journal_entries')
      .select('id, date')
      .eq('user_id', userId)
      .eq('deleted', false)
      .gte('date', from)
      .lte('date', to),
    db.from('categories').select('id, name, pos, is_daily_meal').eq('user_id', userId).eq('deleted', false),
    db
      .from('bank_accounts')
      .select('name, balance, monthly_admin_fee')
      .eq('user_id', userId)
      .eq('deleted', false),
    // Uang aman: tidak terikat bulan, semua baris aktif milik user.
    db.from('bank_holds').select('label, amount').eq('user_id', userId).eq('deleted', false),
    db
      .from('planned_payments')
      .select('name, amount')
      .eq('user_id', userId)
      .eq('month', month)
      .eq('deleted', false),
  ])
  for (const r of [budgets, entries, categories, banks, holds, payments]) if (r.error) throw r.error

  const entryRows = (entries.data ?? []) as JournalEntry[]
  const items: ExpenseItem[] = []
  // .in() dipecah per 100 id supaya URL tidak terlalu panjang.
  for (let i = 0; i < entryRows.length; i += 100) {
    const ids = entryRows.slice(i, i + 100).map((e) => e.id)
    const { data, error } = await db
      .from('expense_items')
      .select('id, entry_id, category_id, pos_override, amount, source_text')
      .eq('user_id', userId)
      .eq('deleted', false)
      .in('entry_id', ids)
    if (error) throw error
    items.push(...((data ?? []) as ExpenseItem[]))
  }

  // Kalau ada dua baris bulan yang sama (dua perangkat offline), pakai yang terbaru.
  const budget =
    ((budgets.data ?? []) as BudgetMonth[]).sort((a, b) => b.updated_at.localeCompare(a.updated_at))[0] ??
    null

  return {
    month,
    budget,
    entries: entryRows,
    items,
    categories: (categories.data ?? []) as Category[],
    bankAccounts: (banks.data ?? []) as BankAccount[],
    bankHolds: ((holds.data ?? []) as { label: string; amount: number }[]),
    plannedPayments: ((payments.data ?? []) as { name: string; amount: number }[]).map((p) => ({
      label: p.name,
      amount: p.amount,
    })),
  }
}

// ---------------------------------------------------------------------
// Ringkasan bulan (salinan summarizeMonth di app)
// Aturan: 3 pos (A/B/C). Pos B ("Pengeluaran sedang") menampung maksimal 15 kategori,
// urut kemunculan pertama di bulan itu. Kategori ke-16 dst dan item bertanda
// 'overload' digabung jadi baris "Overload" di dalam pos B. 'excluded' = Tidak dihitung.
// ---------------------------------------------------------------------

export const POS_B_ROW_LIMIT = 15
const OVERLOAD_KEY = 'overload'

export interface CategoryTotal {
  key: string
  name: string
  amount: number
}
export interface PosSummary {
  pct: number
  allocation: number
  used: number
  rest: number
}
export interface MonthSummary {
  budget: number
  used: number
  rest: number
  pos: Record<Pos, PosSummary>
  excluded: number
  excludedTotals: CategoryTotal[]
  categoryTotals: Record<Pos, CategoryTotal[]>
  mealsPerDay: number[] // index 0 = tanggal 1
}

export function effectivePos(item: ExpenseItem, category: Category | undefined): PosOverride {
  return item.pos_override ?? category?.pos ?? 'C'
}

function posPct(b: BudgetMonth, pos: Pos): number {
  if (pos === 'A') return Number(b.pos_a_pct)
  if (pos === 'B') return Number(b.pos_b_pct)
  return Number(b.pos_c_pct)
}

function addTotal(list: CategoryTotal[], key: string, name: string, amount: number) {
  const found = list.find((c) => c.key === key)
  if (found) found.amount += amount
  else list.push({ key, name, amount })
}

function isOverflow(list: CategoryTotal[], key: string) {
  if (list.some((c) => c.key === key)) return false
  return list.filter((c) => c.key !== OVERLOAD_KEY).length >= POS_B_ROW_LIMIT
}

const EMPTY_BUDGET: BudgetMonth = {
  id: '',
  month: '',
  total_budget: 0,
  pos_a_pct: 0,
  pos_b_pct: 0,
  pos_c_pct: 0,
  overload_pct: 0,
  updated_at: '',
}

export function summarize(data: MonthData): MonthSummary {
  const budget = data.budget ?? EMPTY_BUDGET
  const byId = new Map(data.categories.map((c) => [c.id, c]))
  const dateOf = new Map(data.entries.map((e) => [e.id, e.date]))
  const used: Record<Pos, number> = { A: 0, B: 0, C: 0 }
  const categoryTotals: Record<Pos, CategoryTotal[]> = { A: [], B: [], C: [] }
  const excludedTotals: CategoryTotal[] = []
  const mealsPerDay = Array.from({ length: 31 }, () => 0)
  let excluded = 0

  const ordered = data.items
    .filter((i) => dateOf.has(i.entry_id))
    .sort((a, b) => dateOf.get(a.entry_id)!.localeCompare(dateOf.get(b.entry_id)!))

  for (const item of ordered) {
    const amount = Number(item.amount)
    const category = item.category_id ? byId.get(item.category_id) : undefined
    const pos = effectivePos(item, category)
    const name = category?.name ?? 'lainnya'
    if (pos === 'excluded') {
      excluded += amount
      addTotal(excludedTotals, category?.id ?? '', name, amount)
      continue
    }
    const target: Pos = pos === 'overload' ? 'B' : pos
    const list = categoryTotals[target]
    const key = category?.id ?? ''
    const overflow = pos === 'overload' || (target === 'B' && isOverflow(list, key))
    used[target] += amount
    addTotal(list, overflow ? OVERLOAD_KEY : key, overflow ? 'Overload' : name, amount)
    if (category?.is_daily_meal) {
      const day = Number(dateOf.get(item.entry_id)!.slice(8, 10))
      if (day >= 1 && day <= 31) mealsPerDay[day - 1] += amount
    }
  }

  const total = Number(budget.total_budget)
  const pos = Object.fromEntries(
    (['A', 'B', 'C'] as Pos[]).map((key) => {
      const allocation = Math.round((total * posPct(budget, key)) / 100)
      return [key, { pct: posPct(budget, key), allocation, used: used[key], rest: allocation - used[key] }]
    }),
  ) as Record<Pos, PosSummary>

  // Urut nominal terbesar, baris Overload selalu paling bawah.
  for (const list of [...Object.values(categoryTotals), excludedTotals]) {
    list.sort(
      (a, b) => Number(a.key === OVERLOAD_KEY) - Number(b.key === OVERLOAD_KEY) || b.amount - a.amount,
    )
  }

  const totalUsed = used.A + used.B + used.C
  return {
    budget: total,
    used: totalUsed,
    rest: total - totalUsed,
    pos,
    excluded,
    excludedTotals,
    categoryTotals,
    mealsPerDay,
  }
}

/** Label pos untuk Sheets: persentase pos (misal "50"), atau "tidak_dihitung". Overload ikut pos B. */
export function posLabel(pos: PosOverride, budget: BudgetMonth | null): string {
  if (pos === 'excluded') return 'tidak_dihitung'
  return String(posPct(budget ?? EMPTY_BUDGET, pos === 'overload' ? 'B' : pos))
}
