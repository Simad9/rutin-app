import 'fake-indexeddb/auto'
import { beforeAll, describe, expect, it } from 'vitest'
import { defineModule } from '@/core/module'
import { db, initDatabase } from './db'
import { saveRow, softDelete } from './repo'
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
