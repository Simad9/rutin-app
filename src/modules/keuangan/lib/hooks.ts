import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { monthKey } from '@/core/lib/format'
import {
  bankAccounts,
  bankHolds,
  budgetMonths,
  categories,
  expenseItems,
  journalEntries,
  plannedPayments,
} from '../db'
import { ensureMonth } from './actions'
import { summarizeBank, summarizeMonth } from './budget'
import { isMonthKey, monthRange } from './dates'

const alive = <T extends { deleted: boolean }>(rows: T[]) => rows.filter((r) => !r.deleted)

export function useSelectedMonth(): string {
  const [params] = useSearchParams()
  const value = params.get('bulan')
  return isMonthKey(value) ? value : monthKey()
}

export function useCategories() {
  return useLiveQuery(async () => alive(await categories().orderBy('name').toArray()), [])
}

export function useBudgetMonth(month: string) {
  useEffect(() => {
    if (month <= monthKey()) void ensureMonth(month)
  }, [month])
  return useLiveQuery(
    async () =>
      (await budgetMonths().where('month').equals(month).toArray()).find((m) => !m.deleted),
    [month],
  )
}

export function useMonthEntries(month: string) {
  return useLiveQuery(async () => {
    const [from, to] = monthRange(month)
    const entries = alive(
      await journalEntries().where('date').between(from, to, true, true).toArray(),
    )
    const items = alive(
      await expenseItems()
        .where('entry_id')
        .anyOf(entries.map((e) => e.id))
        .toArray(),
    )
    return { entries: entries.sort((a, b) => b.date.localeCompare(a.date)), items }
  }, [month])
}

export function useMonthSummary(month: string) {
  const budget = useBudgetMonth(month)
  const data = useMonthEntries(month)
  const cats = useCategories()
  const summary = useMemo(
    () =>
      budget && data && cats ? summarizeMonth(budget, data.entries, data.items, cats) : undefined,
    [budget, data, cats],
  )
  return { budget, entries: data?.entries, items: data?.items, categories: cats, summary }
}

export function useEntry(date: string) {
  return useLiveQuery(async () => {
    const entry = (await journalEntries().where('date').equals(date).toArray()).find(
      (e) => !e.deleted,
    )
    const items = entry
      ? alive(await expenseItems().where('entry_id').equals(entry.id).toArray())
      : []
    return { entry: entry ?? null, items }
  }, [date])
}

export function usePlannedPayments(month: string) {
  return useLiveQuery(
    async () => alive(await plannedPayments().where('month').equals(month).toArray()),
    [month],
  )
}

export function useBankAccounts() {
  return useLiveQuery(
    async () => alive(await bankAccounts().toArray()).sort((a, b) => a.name.localeCompare(b.name)),
    [],
  )
}

export function useBankHolds(month: string) {
  return useLiveQuery(
    async () => alive(await bankHolds().where('month').equals(month).toArray()),
    [month],
  )
}

export function useBankSummary(month: string) {
  const budget = useBudgetMonth(month)
  const accounts = useBankAccounts()
  const holds = useBankHolds(month)
  const payments = usePlannedPayments(month)
  return useMemo(() => {
    if (!budget || !accounts || !holds || !payments) return undefined
    const total = accounts.reduce((s, a) => s + a.balance, 0)
    const held = holds.reduce((s, h) => s + h.amount, 0)
    const planned = payments.reduce((s, p) => s + p.amount, 0)
    return summarizeBank(total, held, budget.total_budget, planned)
  }, [budget, accounts, holds, payments])
}

export function useBudgetMonths() {
  return useLiveQuery(
    async () => alive(await budgetMonths().orderBy('month').reverse().toArray()),
    [],
  )
}
