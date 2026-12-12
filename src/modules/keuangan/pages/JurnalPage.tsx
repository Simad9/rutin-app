import { CalendarDays } from 'lucide-react'
import { Link, Navigate, useParams } from 'react-router'
import { formatRupiah, todayKey } from '@/core/lib/format'
import { BankCard } from '../components/BankCard'
import { BudgetLeftCard } from '../components/BudgetLeftCard'
import { DatePickerButton } from '../components/DatePickerButton'
import { DayList } from '../components/DayList'
import { JournalEditor } from '../components/JournalEditor'
import { PosCard } from '../components/PosCard'
import { SummaryChips } from '../components/SummaryChips'
import { POS_ORDER } from '../lib/budget'
import { dateTitle, fullDateLabel, isDateKey, monthLabel, monthOf } from '../lib/dates'
import { useBankSummary, useEntry, useMonthSummary } from '../lib/hooks'

export default function JurnalPage() {
  const params = useParams()
  const today = todayKey()
  if (params.date !== undefined && (!isDateKey(params.date) || params.date > today)) {
    return <Navigate to="/keuangan" replace />
  }
  const date = params.date ?? today
  return <JurnalView key={date} date={date} isToday={date === today} />
}

function JurnalView({ date, isToday }: { date: string; isToday: boolean }) {
  const month = monthOf(date)
  const entry = useEntry(date)
  const { budget, entries, items, categories, summary } = useMonthSummary(month)
  const bank = useBankSummary(month)

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 xl:h-[calc(100svh-4.5rem)] xl:grid-cols-[300px_minmax(0,1fr)_340px] xl:grid-rows-[minmax(0,1fr)] xl:gap-8">
      <aside className="hidden min-h-0 flex-col gap-4 xl:flex" aria-label="Daftar jurnal bulan ini">
        <div>
          <h2 className="text-xl font-semibold capitalize">{monthLabel(month)}</h2>
          {summary && entries && (
            <p className="tabular mt-1 text-sm text-muted-foreground">
              Terpakai {formatRupiah(summary.used)} · {entries.length} hari
            </p>
          )}
        </div>
        {entries && items && categories && (
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <DayList
              month={month}
              entries={entries}
              items={items}
              categories={categories}
              activeDate={date}
            />
          </div>
        )}
      </aside>

      <section className="min-w-0 space-y-5 xl:-mx-1 xl:overflow-y-auto xl:px-1">
        <header className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground md:text-sm">{fullDateLabel(date)}</p>
            <h1 className="text-xl font-semibold md:text-2xl">
              {isToday ? 'Jurnal hari ini' : `Jurnal ${dateTitle(date)}`}
            </h1>
          </div>
          <div className="flex shrink-0 gap-2">
            <DatePickerButton value={date} />
            <Link
              to={`/keuangan/jurnal?bulan=${month}`}
              aria-label="Daftar jurnal"
              className="inline-flex size-11 shrink-0 items-center justify-center rounded-md border bg-muted hover:bg-muted/70 xl:hidden"
            >
              <CalendarDays className="size-5" strokeWidth={1.75} aria-hidden />
            </Link>
          </div>
        </header>

        {entry && (
          <JournalEditor date={date} initialText={entry.entry?.text ?? ''} isToday={isToday} />
        )}
        {entry && categories && (
          <SummaryChips date={date} items={entry.items} categories={categories} budget={budget} />
        )}
      </section>

      <aside
        className="grid content-start gap-4 md:grid-cols-2 xl:grid-cols-1 xl:overflow-y-auto"
        aria-label="Ringkasan budget"
      >
        {summary && <BudgetLeftCard month={month} summary={summary} />}
        {bank && <BankCard data={bank} />}
        {summary &&
          POS_ORDER.map((p) => (
            <div key={p} className="hidden md:block">
              <PosCard
                data={summary.pos[p]}
                to={`/keuangan/pembagian/${p.toLowerCase()}?bulan=${month}`}
              />
            </div>
          ))}
      </aside>
    </div>
  )
}
