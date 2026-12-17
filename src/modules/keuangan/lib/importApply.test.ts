import 'fake-indexeddb/auto'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { initDatabase } from '@/core/db'
import { defineModule } from '@/core/module'
import { keuanganTables, type KeuanganTable } from '../db'
import {
  bankAccounts,
  budgetMonths,
  categories,
  expenseItems,
  journalEntries,
  plannedPayments,
} from '../db'
import { seedCategories } from './actions'
import { applyDocsImport, applyTabunganImport, planDocsImport } from './importApply'
import type { ImportedDay, TabunganImport } from './importer'

vi.mock('@/core/sync/sync', () => ({
  whenInitialSync: () => Promise.resolve(),
  accountSwitchPending: () => Promise.resolve(false),
}))

// Data palsu saja.
const DAYS: ImportedDay[] = [
  {
    date: '2030-03-01',
    text: 'Senin, beli molen 4 ribu, terus makan siang warteg 12 ribu',
    summary: [
      { category: 'makan', amount: 12000 },
      { category: 'jajan', amount: 4000 },
    ],
  },
  {
    // Parser salah baca: "pulang beli 10 ribu" tidak ada kategorinya, dan langganan
    // tidak punya angka di teks. Ringkasan manual yang dipakai.
    date: '2030-03-02',
    text: 'Selasa, makan siang warteg 12 ribu, pulang beli 10 ribu, bayar langganan',
    summary: [
      { category: 'makan', amount: 22000 },
      { category: 'langganan', amount: 150000 },
    ],
  },
]

beforeAll(async () => {
  initDatabase([
    defineModule({
      id: 'keuangan',
      name: 'Keuangan',
      icon: (() => null) as never,
      tagline: '',
      nav: [],
      more: [],
      routes: [],
      tables: keuanganTables,
      syncedTables: Object.keys(keuanganTables) as KeuanganTable[],
    }),
  ])
  await seedCategories()
})

async function totalsOn(date: string) {
  const entry = await journalEntries().where('date').equals(date).first()
  const cats = new Map((await categories().toArray()).map((c) => [c.id, c.name]))
  const items = (await expenseItems().where('entry_id').equals(entry!.id).toArray()).filter(
    (i) => !i.deleted,
  )
  const totals: Record<string, number> = {}
  for (const i of items) {
    const name = cats.get(i.category_id ?? '') ?? '?'
    totals[name] = (totals[name] ?? 0) + i.amount
  }
  return totals
}

describe('impor jurnal Docs', () => {
  it('pratinjau menandai hari yang tidak cocok dan kategori baru', async () => {
    const plan = await planDocsImport(DAYS)
    expect(plan.days.map((d) => [d.status, d.matches])).toEqual([
      ['baru', true],
      ['baru', false],
    ])
    expect(plan.newCategories).toEqual(['langganan'])
    expect(await journalEntries().count()).toBe(0)
  })

  it('menyimpan jurnal dengan total sama persis seperti ringkasan manual', async () => {
    expect(await applyDocsImport(DAYS)).toEqual({ imported: 2, skipped: 0 })
    expect(await totalsOn('2030-03-01')).toEqual({ makan: 12000, jajan: 4000 })
    expect(await totalsOn('2030-03-02')).toEqual({ makan: 22000, langganan: 150000 })
    const langganan = (await categories().toArray()).find((c) => c.name === 'langganan')
    expect(langganan?.pos).toBe('C')
    expect(await budgetMonths().where('month').equals('2030-03').count()).toBe(1)
  })

  it('impor ulang tidak membuat data dobel', async () => {
    const before = await expenseItems().count()
    expect(await applyDocsImport(DAYS)).toEqual({ imported: 0, skipped: 2 })
    expect(await expenseItems().count()).toBe(before)
    expect(await journalEntries().count()).toBe(2)
  })
})

describe('impor sheet Tabungan', () => {
  const SHEET: TabunganImport = {
    month: '2030-03',
    total_budget: 3_000_000,
    pos_a_pct: 50,
    pos_b_pct: 30,
    pos_c_pct: 20,
    overload_pct: 12,
    planned: [
      { name: 'Sewa', amount: 900_000 },
      { name: 'pulsa', amount: 30_000 },
    ],
    sectionTwo: ['parkir', 'ojek'],
    banks: [{ name: 'Bank Uji', balance: 500_000, monthly_admin_fee: 2_000 }],
    warnings: [],
  }

  it('mengisi budget, rencana, kategori 40%, dan rekening tanpa dobel', async () => {
    await applyTabunganImport(SHEET)
    await applyTabunganImport(SHEET)
    const month = await budgetMonths().where('month').equals('2030-03').first()
    expect(month).toMatchObject({ total_budget: 3_000_000, pos_c_pct: 20, overload_pct: 12 })
    const payments = await plannedPayments().where('month').equals('2030-03').toArray()
    const rows = payments
      .map((p) => [p.name, p.amount] as const)
      .sort(([a], [b]) => a.localeCompare(b))
    expect(rows).toEqual([
      ['pulsa', 30_000],
      ['Sewa', 900_000],
    ])
    const ojek = (await categories().toArray()).filter((c) => c.name === 'ojek')
    expect(ojek).toHaveLength(1)
    expect(ojek[0]?.pos).toBe('B')
    expect(await bankAccounts().count()).toBe(1)
  })
})
