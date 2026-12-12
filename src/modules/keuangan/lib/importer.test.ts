import { describe, expect, it } from 'vitest'
import { parseDocsJournal, parseIdNumber, parseSummary, parseTabunganCsv } from './importer'

// Data palsu saja. Jangan taruh data keuangan asli di test (lihat data-import/README.md).
const DOCS = `Judul Catatan

—Bulan Maret—

01/xx/2030

Senin, beli roti 4 ribu, terus makan siang nasi goreng 12 ribu

(makan 12 - jajan 4)

02/xx/2030

Selasa, isi galon 6 ribu, beli sabun cuci 9,5 ribu

(galon 6 - barang-barang 9,5)

03/xx/2030

Rabu,

—Bulan April—

01/xx/2030

Kamis, langganan aplikasi

(langganan 150)
`

describe('parseDocsJournal', () => {
  it('membaca tanggal, teks, dan ringkasan per hari', () => {
    expect(parseDocsJournal(DOCS)).toEqual([
      {
        date: '2030-03-01',
        text: 'Senin, beli roti 4 ribu, terus makan siang nasi goreng 12 ribu',
        summary: [
          { category: 'makan', amount: 12000 },
          { category: 'jajan', amount: 4000 },
        ],
      },
      {
        date: '2030-03-02',
        text: 'Selasa, isi galon 6 ribu, beli sabun cuci 9,5 ribu',
        summary: [
          { category: 'galon', amount: 6000 },
          { category: 'barang-barang', amount: 9500 },
        ],
      },
      {
        date: '2030-04-01',
        text: 'Kamis, langganan aplikasi',
        summary: [{ category: 'langganan', amount: 150000 }],
      },
    ])
  })

  it('melewati hari yang hanya berisi nama hari', () => {
    expect(parseDocsJournal(DOCS).map((d) => d.date)).not.toContain('2030-03-03')
  })

  it('memakai bulan dari tanggal jika tidak ditulis xx', () => {
    expect(parseDocsJournal('05/06/2031\nJumat, parkir 2 ribu\n(parkir 2)')[0]?.date).toBe(
      '2031-06-05',
    )
  })
})

describe('parseSummary', () => {
  it('menolak teks dalam kurung yang bukan ringkasan', () => {
    expect(parseSummary('lupa harganya')).toBeNull()
    expect(parseSummary('obat 1 jt')).toEqual([{ category: 'obat', amount: 1_000_000 }])
  })
})

describe('parseIdNumber', () => {
  it('membaca format angka Indonesia', () => {
    expect(parseIdNumber('1.234.567,89')).toBe(1234568)
    expect(parseIdNumber('Rp4.090.000')).toBe(4090000)
    expect(parseIdNumber('-2.000,50')).toBe(-2000)
    expect(parseIdNumber('abc')).toBeNull()
  })
})

// Bentuk sama dengan ekspor CSV sheet Tabungan, angka palsu.
const row = (cells: Record<string, string>) =>
  Array.from({ length: 20 }, (_, i) => `"${cells[String.fromCharCode(65 + i)] ?? ''}"`).join(',')
const CSV = [
  row({ C: '15/03/2030', G: 'NOW' }),
  row({ A: 'TABUNGAN PER BULAN =', C: '3.000.000', N: 'Rencana Pemakaian Uang (Estimasi aja)' }),
  row({ A: '20%', C: '600.000', D: '1.000.000,50', G: 'Total Persenan', N: 'Sewa', O: '900.000' }),
  row({ D: '200.000,00', G: 'Total Uang', H: '1.200.000,50', N: 'pulsa', O: '30.000' }),
  row({ A: 'claude', B: '100.000', G: 'Potong Uang', N: 'air', O: '20.000' }),
  row({ D: '995.000,50' }),
  row({ D: '197.000,00' }),
  row({ O: 'Rp950.000' }),
  row({ A: '30%', C: '900.000', J: 'Overload Data' }),
  row({ J: '12%' }),
  row({ A: '50%', C: '1.500.000' }),
  row({ F: 'List Untuk Bagian 25% / Section 2' }),
  row({ F: 'parkir', G: 'ojek', H: 'cukur' }),
  row({ F: 'fotocopy', G: 'tiket kapal' }),
  row({}),
].join('\n')

describe('parseTabunganCsv', () => {
  it('membaca budget, pos, overload, rencana, daftar section 2, dan bank', () => {
    expect(parseTabunganCsv(CSV)).toEqual({
      month: '2030-03',
      total_budget: 3_000_000,
      pos_a_pct: 50,
      pos_b_pct: 30,
      pos_c_pct: 20,
      overload_pct: 12,
      planned: [
        { name: 'Sewa', amount: 900_000 },
        { name: 'pulsa', amount: 30_000 },
        { name: 'air', amount: 20_000 },
      ],
      sectionTwo: ['parkir', 'ojek', 'cukur', 'fotocopy', 'tiket kapal'],
      banks: [
        { name: 'BCA', balance: 1_000_001, monthly_admin_fee: 5_000 },
        { name: 'BSI', balance: 200_000, monthly_admin_fee: 3_000 },
      ],
      warnings: [],
    })
  })

  it('melewati bank jika jumlahnya tidak cocok dengan Total Uang', () => {
    const broken = CSV.replace('1.200.000,50', '9.999.999')
    const result = parseTabunganCsv(broken)
    expect(result.banks).toEqual([])
    expect(result.warnings).toContain('Saldo bank tidak cocok dengan Total Uang, dilewati.')
  })
})
