import 'fake-indexeddb/auto'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { db, initDatabase } from '@/core/db'
import { clearErrorLogs, logError, MAX_ERROR_LOGS } from './errorLog'

beforeAll(() => initDatabase([]))
beforeEach(() => clearErrorLogs())

describe('logError', () => {
  it('menyimpan pesan, sumber, dan stack', async () => {
    await logError('sync', new Error('gagal upsert'))
    const [item] = await db.error_logs.toArray()
    expect(item).toMatchObject({ source: 'sync', message: 'gagal upsert' })
    expect(item?.stack).toBeTypeOf('string')
  })

  it('menerima nilai bukan Error dan memotong pesan panjang', async () => {
    await logError('promise', 'x'.repeat(1000))
    const [item] = await db.error_logs.toArray()
    expect(item?.message).toHaveLength(300)
  })

  it(`hanya menyimpan ${MAX_ERROR_LOGS} catatan terbaru`, async () => {
    for (let i = 0; i < MAX_ERROR_LOGS + 5; i++) await logError('test', new Error(`e${i}`))
    expect(await db.error_logs.count()).toBe(MAX_ERROR_LOGS)
    expect((await db.error_logs.orderBy('id').first())?.message).toBe('e5')
  })
})
