import { db } from '@/core/db'
import type { SyncedRow, TableSchema } from '@/core/db/types'

// Tabel modul Keuangan. Kolom mengikuti docs/prd/prd.md bagian 7.
// Pasangan Postgres: supabase/migrations/0100_keuangan.sql (belum dibuat).

export type Pos = 'A' | 'B' | 'C'
export type PosOverride = Pos | 'overload' | 'excluded'

export interface BudgetMonth extends SyncedRow {
  month: string // yyyy-MM
  total_budget: number
  pos_a_pct: number
  pos_b_pct: number
  pos_c_pct: number
  overload_pct: number
}

export interface Category extends SyncedRow {
  name: string
  pos: Pos
  is_daily_meal: boolean
  keywords: string[]
}

export interface JournalEntry extends SyncedRow {
  date: string // yyyy-MM-dd, Asia/Jakarta
  text: string
  confirmed_at: string | null
}

export interface ExpenseItem extends SyncedRow {
  entry_id: string
  category_id: string | null
  pos_override: PosOverride | null
  amount: number // rupiah
  source_text: string
}

export interface BankAccount extends SyncedRow {
  name: string
  balance: number
  monthly_admin_fee: number
}

export interface BankHold extends SyncedRow {
  month: string
  label: string
  amount: number
}

export interface PlannedPayment extends SyncedRow {
  month: string
  name: string
  amount: number
}

export const keuanganTables = {
  budget_months: 'id, &month, updated_at',
  categories: 'id, name, pos, updated_at',
  journal_entries: 'id, &date, updated_at',
  expense_items: 'id, entry_id, category_id, updated_at',
  bank_accounts: 'id, updated_at',
  bank_holds: 'id, month, updated_at',
  planned_payments: 'id, month, updated_at',
} satisfies TableSchema

export type KeuanganTable = keyof typeof keuanganTables

// Akses bertipe ke tabel modul. Tulis tetap lewat saveRow() dari @/core/db.
export const budgetMonths = () => db.table<BudgetMonth, string>('budget_months')
export const categories = () => db.table<Category, string>('categories')
export const journalEntries = () => db.table<JournalEntry, string>('journal_entries')
export const expenseItems = () => db.table<ExpenseItem, string>('expense_items')
export const bankAccounts = () => db.table<BankAccount, string>('bank_accounts')
export const bankHolds = () => db.table<BankHold, string>('bank_holds')
export const plannedPayments = () => db.table<PlannedPayment, string>('planned_payments')
