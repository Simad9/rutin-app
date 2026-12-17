import { describe, expect, it } from 'vitest'
import type { BudgetMonth, Category, ExpenseItem, JournalEntry } from '../db'
import { groupChips, summarizeBank, summarizeMonth } from './budget'

const base = { user_id: null, updated_at: '2026-01-01T00:00:00Z', deleted: false }

const budget: BudgetMonth = {
  ...base,
  id: 'm',
  month: '2026-01',
  total_budget: 1_000_000,
  pos_a_pct: 50,
  pos_b_pct: 40,
  pos_c_pct: 10,
  overload_pct: 15,
}

const cats: Category[] = [
  { ...base, id: 'makan', name: 'makan', pos: 'A', is_daily_meal: true, keywords: [] },
  { ...base, id: 'bensin', name: 'bensin', pos: 'B', is_daily_meal: false, keywords: [] },
]

const entries: JournalEntry[] = [
  { ...base, id: 'e1', date: '2026-01-02', text: '', confirmed_at: null },
]

const item = (id: string, patch: Partial<ExpenseItem>): ExpenseItem => ({
  ...base,
  id,
  entry_id: 'e1',
  category_id: null,
  pos_override: null,
  amount: 10_000,
  source_text: '',
  ...patch,
})

describe('summarizeMonth', () => {
  it('memisah item tidak dihitung dari pos', () => {
    const items = [
      item('1', { category_id: 'makan', amount: 20_000 }),
      item('2', { category_id: 'makan', amount: 15_000, pos_override: 'excluded' }),
      item('3', { category_id: 'bensin', amount: 450_000 }),
    ]
    const s = summarizeMonth(budget, entries, items, cats)
    expect(s.excluded).toBe(15_000)
    expect(s.excludedItems.map((i) => i.id)).toEqual(['2'])
    expect(s.pos.A.used).toBe(20_000)
    expect(s.pos.B.used).toBe(450_000)
    expect(s.categoryTotals.A[0]?.items.map((i) => i.id)).toEqual(['1'])
    expect(s.mealsPerDay[2]).toBe(20_000)
  })

  it('kategori ke-16 pos B masuk baris overload di pos B', () => {
    const many: Category[] = Array.from({ length: 17 }, (_, i) => ({
      ...base,
      id: `b${i}`,
      name: `b${i}`,
      pos: 'B',
      is_daily_meal: false,
      keywords: [],
    }))
    const items = many.map((c, i) => item(`i${i}`, { category_id: c.id, amount: 1_000 }))
    const s = summarizeMonth(budget, entries, items, many)
    const rows = s.categoryTotals.B
    expect(rows).toHaveLength(16)
    expect(rows.at(-1)).toMatchObject({ key: 'overload', amount: 2_000 })
    expect(s.pos.B.used).toBe(17_000)
  })
})

describe('groupChips', () => {
  it('chip tak dikenal memakai kata asli dan ditandai', () => {
    const chips = groupChips(
      [
        item('1', { source_text: 'beli payung 30 ribu', amount: 30_000 }),
        item('2', { category_id: 'makan', amount: 17_000 }),
        item('3', { category_id: 'makan', amount: 15_000, pos_override: 'excluded' }),
      ],
      cats,
    )
    expect(chips.map((c) => [c.label, c.unknown, c.pos, c.amount])).toEqual([
      ['payung', true, 'C', 30_000],
      ['makan', false, 'A', 17_000],
      ['makan', false, 'excluded', 15_000],
    ])
  })
})

describe('summarizeBank', () => {
  it('memotong admin lalu menghitung tiap uang psikologi terpisah (contoh spreadsheet)', () => {
    const accounts = [
      { balance: 1_509_285.88, monthly_admin_fee: 10_000 },
      { balance: 292_175, monthly_admin_fee: 3_000 },
    ]
    expect(summarizeBank(accounts, [1_000_000, 500_000])).toEqual({
      totalMoney: 1_801_460.88,
      adminFees: 13_000,
      afterAdmin: 1_788_460.88,
      reserves: [
        { amount: 500_000, remaining: 1_288_460.88 },
        { amount: 1_000_000, remaining: 788_460.88 },
      ],
    })
  })

  it('tanpa uang psikologi tidak ada permisalan', () => {
    expect(summarizeBank([{ balance: 100, monthly_admin_fee: 0 }], []).reserves).toEqual([])
  })
})
