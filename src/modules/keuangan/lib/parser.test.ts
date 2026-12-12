import { describe, expect, it } from 'vitest'
import { SEED_CATEGORIES } from './defaults'
import { formatRibu, keywordFrom, parseJournal } from './parser'

const keywords = Object.fromEntries(SEED_CATEGORIES.map((c) => [c.name, c.keywords]))
const summary = (text: string) => parseJournal(text, keywords).map((i) => [i.category, i.amount])

describe('parseJournal', () => {
  it('membaca contoh jurnal di PRD', () => {
    const text =
      'Jumat, beli jajan molen 5 ribu, terus makan siang ayam bakar 17 ribu, terus makan malamnya kwetiau 15 ribu. Isi galon 7 ribu, parkir 2 ribu.'
    expect(summary(text)).toEqual([
      ['jajan', 5000],
      ['makan', 17000],
      ['makan', 15000],
      ['galon', 7000],
      ['parkir', 2000],
    ])
  })

  it('membaca format angka ribuan, desimal, dan juta', () => {
    expect(
      summary('kopi 5,5 ribu, kuota 17rb, bensin 20k, obat 382,5, kost 1 juta, galon 1jt'),
    ).toEqual([
      ['jajan', 5500],
      ['kuota', 17000],
      ['bensin', 20000],
      ['obat', 382500],
      ['', 1000000],
      ['galon', 1000000],
    ])
  })

  it('angka tanpa satuan dibaca ribuan, kecuali sudah ditulis rupiah penuh', () => {
    expect(summary('sayur 16, laundry 17.500')).toEqual([
      ['sayur', 16000],
      ['laundry', 17500],
    ])
  })

  it('memakai kata kunci terdekat sebelum angka', () => {
    expect(summary('terus malamnya beli ketoprak 14 ribu')).toEqual([['makan', 14000]])
  })

  it('waktu makan tanpa nama makanan tetap makan, kecuali ada kata jajan', () => {
    expect(summary('siang 20 ribu')).toEqual([['makan', 20000]])
    expect(summary('siang jajan 8 ribu')).toEqual([['jajan', 8000]])
  })

  it('kategori tak dikenal dikosongkan dan tanggal tidak dibaca sebagai uang', () => {
    expect(summary('tanggal 11 Des beli payung 30 ribu')).toEqual([['', 30000]])
  })

  it('menyimpan potongan teks asal', () => {
    const [item] = parseJournal('Kamis, pagi jajan kopi 7 ribu', keywords)
    expect(item?.source_text).toBe('Kamis, pagi jajan kopi 7 ribu')
  })
})

describe('helper', () => {
  it('keywordFrom mengambil kata terakhir sebelum angka', () => {
    expect(keywordFrom('beli payung 30 ribu')).toBe('payung')
  })

  it('formatRibu memakai koma desimal', () => {
    expect(formatRibu(7500)).toBe('7,5')
    expect(formatRibu(32000)).toBe('32')
  })
})
