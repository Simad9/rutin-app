import { addMonths, format, getDaysInMonth, parseISO } from 'date-fns'
import { id } from 'date-fns/locale'

export function monthLabel(month: string): string {
  return format(parseISO(`${month}-01`), 'LLLL yyyy', { locale: id })
}

export function monthName(month: string): string {
  return format(parseISO(`${month}-01`), 'LLLL', { locale: id })
}

export function dayLabel(date: string): string {
  return format(parseISO(date), 'EEEE, d MMM', { locale: id })
}

export function fullDateLabel(date: string): string {
  return format(parseISO(date), 'EEEE, d MMMM yyyy', { locale: id })
}

export function dateTitle(date: string): string {
  return format(parseISO(date), 'd MMMM', { locale: id })
}

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function monthRange(month: string): [string, string] {
  return [`${month}-01`, `${month}-31`]
}

export function daysIn(month: string): number {
  return getDaysInMonth(parseISO(`${month}-01`))
}

export function previousMonth(month: string): string {
  return format(addMonths(parseISO(`${month}-01`), -1), 'yyyy-MM')
}

export function nextMonth(month: string): string {
  return format(addMonths(parseISO(`${month}-01`), 1), 'yyyy-MM')
}

export function isMonthKey(value: string | null): value is string {
  return !!value && /^\d{4}-\d{2}$/.test(value)
}

export function isDateKey(value: string | undefined): value is string {
  return !!value && /^\d{4}-\d{2}-\d{2}$/.test(value)
}
