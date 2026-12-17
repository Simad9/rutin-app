import { saveRow, seedRow, softDelete, stableId } from '@/core/db'
import { monthKey } from '@/core/lib/format'
import { accountSwitchPending, whenInitialSync } from '@/core/sync/sync'
import {
  bankAccounts,
  bankHolds,
  budgetMonths,
  categories,
  expenseItems,
  journalEntries,
  plannedPayments,
  type BankAccount,
  type BankHold,
  type BudgetMonth,
  type Category,
  type ExpenseItem,
  type JournalEntry,
  type PlannedPayment,
  type PosOverride,
} from '../db'
import type { ChipGroup } from './budget'
import { DEFAULT_BUDGET, SEED_CATEGORIES } from './defaults'
import { keywordFrom, parseJournal, type KeywordMap } from './parser'

const pendingMonths = new Map<string, Promise<BudgetMonth>>()

export function ensureMonth(month: string): Promise<BudgetMonth> {
  const pending = pendingMonths.get(month)
  if (pending) return pending
  const task = createMonthIfMissing(month).finally(() => pendingMonths.delete(month))
  pendingMonths.set(month, task)
  return task
}

async function createMonthIfMissing(month: string): Promise<BudgetMonth> {
  // Tarik data server dulu: bulan ini mungkin sudah dibuat di sesi sebelumnya.
  await whenInitialSync()
  if (await accountSwitchPending()) throw new Error('Sedang ganti akun, bulan belum dibuat.')
  const sameMonth = await budgetMonths().where('month').equals(month).toArray()
  const existing = sameMonth.find((m) => !m.deleted) ?? sameMonth[0]
  if (existing) return existing
  const previous = (
    await budgetMonths().where('month').below(month).reverse().sortBy('month')
  ).find((m) => !m.deleted)
  const template = previous
    ? {
        total_budget: previous.total_budget,
        pos_a_pct: previous.pos_a_pct,
        pos_b_pct: previous.pos_b_pct,
        pos_c_pct: previous.pos_c_pct,
        overload_pct: previous.overload_pct,
      }
    : DEFAULT_BUDGET
  // Id tetap per bulan: perangkat lain yang membuat bulan yang sama menyatu, tidak dobel.
  const created = await seedRow<BudgetMonth>('budget_months', {
    id: await stableId('budget_months', month),
    month,
    ...template,
  })
  if (previous) {
    const payments = await plannedPayments().where('month').equals(previous.month).toArray()
    for (const p of payments.filter((p) => !p.deleted)) {
      await seedRow<PlannedPayment>('planned_payments', {
        id: await stableId('planned_payments', `${month}:${p.name}`),
        month,
        name: p.name,
        amount: p.amount,
      })
    }
  }
  return created
}

export async function seedCategories(): Promise<void> {
  if ((await categories().count()) > 0) return
  if (await accountSwitchPending()) return
  for (const c of SEED_CATEGORIES) {
    await seedRow<Category>('categories', {
      id: await stableId('categories', c.name),
      name: c.name,
      pos: c.pos,
      is_daily_meal: c.is_daily_meal ?? false,
      keywords: c.keywords,
    })
  }
}

export async function startKeuangan(): Promise<void> {
  await seedCategories()
  await ensureMonth(monthKey())
}

function keywordMap(list: Category[]): KeywordMap {
  return Object.fromEntries(list.filter((c) => !c.deleted).map((c) => [c.name, c.keywords]))
}

async function entryFor(date: string): Promise<JournalEntry> {
  const sameDate = await journalEntries().where('date').equals(date).toArray()
  const existing = sameDate.find((e) => !e.deleted) ?? sameDate[0]
  if (existing) return existing
  // Id tetap per tanggal: jurnal hari yang sama dari HP dan laptop jadi satu baris.
  return seedRow<JournalEntry>('journal_entries', {
    id: await stableId('journal_entries', date),
    date,
    text: '',
    confirmed_at: null,
  })
}

let journalQueue: Promise<void> = Promise.resolve()

export function saveJournal(date: string, text: string): Promise<void> {
  journalQueue = journalQueue.catch(() => undefined).then(() => writeJournal(date, text))
  return journalQueue
}

async function writeJournal(date: string, text: string): Promise<void> {
  const current = await entryFor(date)
  const entry =
    current.text === text && !current.deleted
      ? current
      : await saveRow<JournalEntry>('journal_entries', { ...current, text, deleted: false })
  await reconcileItems(entry, text)
}

async function reconcileItems(entry: JournalEntry, text: string): Promise<void> {
  const cats = await categories().toArray()
  const idByName = new Map(cats.filter((c) => !c.deleted).map((c) => [c.name, c.id]))
  const parsed = parseJournal(text, keywordMap(cats))
  const existing = (await expenseItems().where('entry_id').equals(entry.id).toArray()).filter(
    (i) => i.source_text !== '',
  )
  const pool = new Map<string, ExpenseItem[]>()
  for (const item of existing)
    pool.set(item.source_text, [...(pool.get(item.source_text) ?? []), item])
  const kept = new Set<string>()

  for (const p of parsed) {
    const candidates = pool.get(p.source_text) ?? []
    const match = candidates.shift()
    if (match) {
      kept.add(match.id)
      continue
    }
    await saveRow<ExpenseItem>('expense_items', {
      entry_id: entry.id,
      category_id: idByName.get(p.category) ?? null,
      pos_override: null,
      amount: p.amount,
      source_text: p.source_text,
    })
  }

  for (const item of existing) {
    if (!kept.has(item.id) && !item.deleted) await softDelete('expense_items', item.id)
  }
}

async function learnKeyword(raw: string, categoryId: string): Promise<void> {
  const keyword = raw.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!keyword) return
  const all = await categories().toArray()
  for (const c of all) {
    if (c.deleted) continue
    const has = c.keywords.includes(keyword)
    if (c.id === categoryId && !has) {
      await saveRow<Category>('categories', { ...c, keywords: [...c.keywords, keyword] })
    } else if (c.id !== categoryId && has && c.name !== keyword) {
      await saveRow<Category>('categories', {
        ...c,
        keywords: c.keywords.filter((k) => k !== keyword),
      })
    }
  }
}

export interface ChipInput {
  categoryId: string | null
  amount: number
  pos: PosOverride
  keyword?: string
}

function overrideFor(pos: PosOverride, category: Category | undefined): PosOverride | null {
  return pos === (category?.pos ?? 'C') ? null : pos
}

export async function updateChip(group: ChipGroup, input: ChipInput): Promise<void> {
  const category = input.categoryId ? await categories().get(input.categoryId) : undefined
  const pos_override = overrideFor(input.pos, category)
  const diff = input.amount - group.amount
  const last = group.items.length - 1
  for (const [index, item] of group.items.entries()) {
    const amount = index === last ? Math.max(item.amount + diff, 0) : item.amount
    await saveRow<ExpenseItem>('expense_items', {
      ...item,
      category_id: input.categoryId,
      pos_override,
      amount,
    })
    if (
      !input.keyword &&
      input.categoryId &&
      input.categoryId !== item.category_id &&
      item.source_text
    ) {
      await learnKeyword(keywordFrom(item.source_text), input.categoryId)
    }
  }
  if (input.keyword && input.categoryId) await learnKeyword(input.keyword, input.categoryId)
}

export async function addChip(date: string, input: ChipInput): Promise<void> {
  const entry = await entryFor(date)
  const category = input.categoryId ? await categories().get(input.categoryId) : undefined
  await saveRow<ExpenseItem>('expense_items', {
    entry_id: entry.id,
    category_id: input.categoryId,
    pos_override: overrideFor(input.pos, category),
    amount: input.amount,
    source_text: '',
  })
  if (input.keyword && input.categoryId) await learnKeyword(input.keyword, input.categoryId)
}

export async function deleteChip(group: ChipGroup): Promise<void> {
  for (const item of group.items) await softDelete('expense_items', item.id)
}

export async function setItemExcluded(item: ExpenseItem, excluded: boolean): Promise<void> {
  await saveRow<ExpenseItem>('expense_items', {
    ...item,
    pos_override: excluded ? 'excluded' : null,
  })
}

export async function saveBudget(budget: BudgetMonth, patch: Partial<BudgetMonth>): Promise<void> {
  await saveRow<BudgetMonth>('budget_months', { ...budget, ...patch })
}

export async function savePlannedPayment(
  month: string,
  row: Pick<PlannedPayment, 'name' | 'amount'> & { id?: string },
): Promise<void> {
  const existing = row.id ? await plannedPayments().get(row.id) : undefined
  await saveRow<PlannedPayment>('planned_payments', { ...existing, month, ...row })
}

export async function saveBankAccount(
  row: Pick<BankAccount, 'name' | 'balance' | 'monthly_admin_fee'> & { id?: string },
): Promise<void> {
  const existing = row.id ? await bankAccounts().get(row.id) : undefined
  await saveRow<BankAccount>('bank_accounts', { ...existing, ...row })
}

export async function updateBalances(balances: Record<string, number>): Promise<void> {
  for (const [id, balance] of Object.entries(balances)) {
    const existing = await bankAccounts().get(id)
    if (existing && existing.balance !== balance) {
      await saveRow<BankAccount>('bank_accounts', { ...existing, balance })
    }
  }
}

export async function saveBankHold(row: Pick<BankHold, 'amount'> & { id?: string }): Promise<void> {
  const existing = row.id ? await bankHolds().get(row.id) : undefined
  // Uang psikologi cukup nominal; kolom label tetap diisi karena NOT NULL di Supabase.
  await saveRow<BankHold>('bank_holds', { month: monthKey(), label: '', ...existing, ...row })
}

export async function saveCategory(
  row: Pick<Category, 'name' | 'pos' | 'is_daily_meal' | 'keywords'> & { id?: string },
): Promise<Category> {
  const existing = row.id ? await categories().get(row.id) : undefined
  return saveRow<Category>('categories', { ...existing, ...row })
}

export function removeRow(
  table: 'planned_payments' | 'bank_accounts' | 'bank_holds' | 'categories',
  id: string,
): Promise<void> {
  return softDelete(table, id)
}
