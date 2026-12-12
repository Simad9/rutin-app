import { CalendarRange } from 'lucide-react'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { formatRupiah, monthKey } from '@/core/lib/format'
import { monthLabel } from '../lib/dates'
import { useBudgetMonths } from '../lib/hooks'

export default function ArsipPage() {
  const current = monthKey()
  const months = useBudgetMonths()?.filter((m) => m.month < current)
  return (
    <ModulePageLayout title="Arsip bulan" back="/lainnya" backMobileOnly className="max-w-xl">
      {months?.length ? (
        <ListGroup>
          {months.map((m) => (
            <ListRow
              key={m.id}
              icon={CalendarRange}
              title={<span className="capitalize">{monthLabel(m.month)}</span>}
              description={`Budget ${formatRupiah(m.total_budget)}`}
              to={`/keuangan/pembagian?bulan=${m.month}`}
            />
          ))}
        </ListGroup>
      ) : (
        months && <p className="text-sm text-muted-foreground">Belum ada bulan sebelumnya.</p>
      )}
    </ModulePageLayout>
  )
}
