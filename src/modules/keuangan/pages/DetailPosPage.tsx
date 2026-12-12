import { Navigate, useParams } from 'react-router'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatRupiah, todayKey } from '@/core/lib/format'
import type { Pos } from '../db'
import { MealGrid } from '../components/MealGrid'
import { POS_META } from '../lib/budget'
import { useMonthSummary, useSelectedMonth } from '../lib/hooks'

const POS_PARAM: Record<string, Pos> = { a: 'A', b: 'B', c: 'C' }

export default function DetailPosPage() {
  const { pos: param } = useParams()
  const pos = param ? POS_PARAM[param] : undefined
  if (!pos) return <Navigate to="/keuangan/pembagian" replace />
  return <DetailPos pos={pos} />
}

function DetailPos({ pos }: { pos: Pos }) {
  const month = useSelectedMonth()
  const { summary, categories } = useMonthSummary(month)
  const data = summary?.pos[pos]
  const totals = summary?.categoryTotals[pos] ?? []
  const hasMeals = categories?.some((c) => c.pos === pos && c.is_daily_meal) ?? false

  return (
    <ModulePageLayout
      title={`${POS_META[pos].label}${data ? ` · ${data.pct}%` : ''}`}
      back={`/keuangan/pembagian?bulan=${month}`}
      className="max-w-3xl"
    >
      {data && (
        <Card className="space-y-3 p-4">
          <p className="text-sm text-muted-foreground">Terpakai</p>
          <p className="tabular text-3xl font-semibold">{formatRupiah(data.used)}</p>
          <Progress value={data.used} max={data.allocation} label="Terpakai" />
          <p className="tabular text-xs text-muted-foreground">
            dari {formatRupiah(data.allocation)} · sisa {formatRupiah(data.rest)}
          </p>
        </Card>
      )}

      <section className="space-y-3">
        <SectionTitle>Per kategori</SectionTitle>
        {totals.length ? (
          <ListGroup>
            {totals.map((t) => (
              <ListRow key={t.key} title={t.name} value={formatRupiah(t.amount)} />
            ))}
          </ListGroup>
        ) : (
          <p className="text-sm text-muted-foreground">Belum ada pengeluaran di pos ini.</p>
        )}
      </section>

      {summary && hasMeals && (
        <section className="space-y-3">
          <SectionTitle aside="dalam ribuan">Makan per hari</SectionTitle>
          <MealGrid month={month} meals={summary.mealsPerDay} today={todayKey()} />
        </section>
      )}
    </ModulePageLayout>
  )
}
