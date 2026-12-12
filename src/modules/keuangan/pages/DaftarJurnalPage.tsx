import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { formatRupiah } from '@/core/lib/format'
import { DayList } from '../components/DayList'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { useMonthSummary, useSelectedMonth } from '../lib/hooks'

export default function DaftarJurnalPage() {
  const month = useSelectedMonth()
  const { entries, items, categories, summary } = useMonthSummary(month)
  return (
    <ModulePageLayout
      title={<MonthSwitcher month={month} path="/keuangan/jurnal" />}
      back="/keuangan"
      className="max-w-2xl"
    >
      {summary && entries && (
        <p className="tabular -mt-3 text-sm text-muted-foreground">
          Total terpakai {formatRupiah(summary.used)} · {entries.length} hari tercatat
        </p>
      )}
      {entries && items && categories && (
        <DayList month={month} entries={entries} items={items} categories={categories} />
      )}
    </ModulePageLayout>
  )
}
