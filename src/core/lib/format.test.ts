import { describe, expect, it } from 'vitest'
import { formatRupiah, monthKey, todayKey } from './format'

describe('format', () => {
  it('format rupiah tanpa desimal', () => {
    expect(formatRupiah(32000)).toBe('Rp 32.000')
  })

  it('pakai zona Asia/Jakarta untuk tanggal', () => {
    // 2026-12-31 18:00 UTC = 2027-01-01 01:00 WIB
    const d = new Date('2026-12-31T18:00:00Z')
    expect(todayKey(d)).toBe('2027-01-01')
    expect(monthKey(d)).toBe('2027-01')
  })
})
