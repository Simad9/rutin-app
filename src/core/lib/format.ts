import { TZDate } from '@date-fns/tz'
import { format } from 'date-fns'

export const APP_TIME_ZONE = 'Asia/Jakarta'

const rupiah = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

/** 32000 -> "Rp 32.000" */
export function formatRupiah(amount: number): string {
  return rupiah.format(amount).replace(/\u00a0/g, ' ')
}

/** Tanggal hari ini di Asia/Jakarta, format "yyyy-MM-dd" (kunci jurnal harian). */
export function todayKey(now: Date = new Date()): string {
  return format(new TZDate(now, APP_TIME_ZONE), 'yyyy-MM-dd')
}

/** Bulan di Asia/Jakarta, format "yyyy-MM" (kunci budget bulanan). */
export function monthKey(now: Date = new Date()): string {
  return format(new TZDate(now, APP_TIME_ZONE), 'yyyy-MM')
}
