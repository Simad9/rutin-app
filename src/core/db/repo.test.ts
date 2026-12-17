import 'fake-indexeddb/auto'
import { beforeAll, describe, expect, it } from 'vitest'
import { defineModule } from '@/core/module'
import { db, initDatabase } from './db'
import { saveRow, SEED_UPDATED_AT, seedRow, softDelete, stableId } from './repo'
import type { SyncedRow } from './types'

interface Note extends SyncedRow {
  text: string
}

beforeAll(() => {
  initDatabase([
    defineModule({
      id: 'test',
      name: 'Test',
      icon: (() => null) as never,
      tagline: '',
      nav: [],
      more: [],
      routes: [],
      tables: { notes: 'id, updated_at' },
      syncedTables: ['notes'],
    }),
  ])
})

describe('saveRow', () => {
  it('menyimpan baris dan mencatat outbox dalam satu transaksi', async () => {
    const row = await saveRow<Note>('notes', { text: 'makan 32' })
    expect(row.id).toMatch(/[0-9a-f-]{36}/)
    expect(row.deleted).toBe(false)
    expect(await db.table('notes').get(row.id)).toMatchObject({ text: 'makan 32' })
    expect(await db.outbox.where('row_id').equals(row.id).count()).toBe(1)
  })

  it('softDelete menandai deleted dan menambah outbox', async () => {
    const row = await saveRow<Note>('notes', { text: 'jajan 5' })
    await softDelete('notes', row.id)
    expect((await db.table<Note>('notes').get(row.id))?.deleted).toBe(true)
    expect(await db.outbox.where('row_id').equals(row.id).count()).toBe(2)
  })
})

describe('stableId', () => {
  it('kunci sama menghasilkan UUID yang sama, kunci beda menghasilkan UUID beda', async () => {
    const a = await stableId('journal_entries', '2026-12-18')
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    expect(await stableId('journal_entries', '2026-12-18')).toBe(a)
    expect(await stableId('journal_entries', '2026-12-19')).not.toBe(a)
    expect(await stableId('budget_months', '2026-12-18')).not.toBe(a)
  })

  it('akun beda menghasilkan UUID beda untuk kunci yang sama', async () => {
    const local = await stableId('budget_months', '2026-12')
    await db.meta.put({ key: 'accountUserId', value: 'user-a' })
    const userA = await stableId('budget_months', '2026-12')
    await db.meta.put({ key: 'accountUserId', value: 'user-b' })
    const userB = await stableId('budget_months', '2026-12')
    await db.meta.delete('accountUserId')
    expect(new Set([local, userA, userB]).size).toBe(3)
  })
})

describe('seedRow', () => {
  it('membuat baris bawaan dengan updated_at 1970 supaya kalah dari perubahan asli', async () => {
    const id = await stableId('notes', 'bawaan')
    const row = await seedRow<Note>('notes', { id, text: '' })
    expect(row.updated_at).toBe(SEED_UPDATED_AT)
    expect(await db.outbox.where('row_id').equals(id).count()).toBe(1)
  })

  it('tidak menimpa baris yang sudah ada', async () => {
    const id = await stableId('notes', 'sudah-ada')
    await saveRow<Note>('notes', { id, text: 'makan 20' })
    const row = await seedRow<Note>('notes', { id, text: '' })
    expect(row.text).toBe('makan 20')
    expect(await db.outbox.where('row_id').equals(id).count()).toBe(1)
  })
})
