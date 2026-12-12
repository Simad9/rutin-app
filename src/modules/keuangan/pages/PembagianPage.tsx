import { Archive, Check, Pencil, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card, IconBox } from '@/components/ui/card'
import { formatRupiah, todayKey } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import { AturPembagianDialog } from '../components/AturPembagianDialog'
import { BankCard } from '../components/BankCard'
import { MealGrid } from '../components/MealGrid'
import { PosCard } from '../components/PosCard'
import { POS_ORDER } from '../lib/budget'
import { monthLabel } from '../lib/dates'
import { useBankSummary, useMonthSummary, useSelectedMonth } from '../lib/hooks'

export default function PembagianPage() {
  const month = useSelectedMonth()
  const { budget, summary } = useMonthSummary(month)
  const bank = useBankSummary(month)
  const [open, setOpen] = useState(false)
  const pctOk = summary ? Math.abs(summary.totalPct - 100) < 0.001 : true

  return (
    <ModulePageLayout
      eyebrow={<span className="capitalize">{monthLabel(month)}</span>}
      title="Pembagian"
      actions={
        budget && (
          <Button
            variant="outline"
            size="icon"
            aria-label="Atur pembagian"
            onClick={() => setOpen(true)}
          >
            <Pencil className="size-5" strokeWidth={1.75} />
          </Button>
        )
      }
    >
      {summary && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="grid grid-cols-3 gap-2 p-4">
            {[
              ['Budget', formatRupiah(summary.budget), ''],
              ['Terpakai', formatRupiah(summary.used), ''],
              [
                'Sisa',
                formatRupiah(summary.rest),
                summary.rest < 0 ? 'text-destructive' : 'text-primary',
              ],
            ].map(([label, value, tone]) => (
              <div key={label} className="min-w-0">
                <p className="text-xs text-muted-foreground">{label}</p>
                <p className={cn('tabular truncate text-sm font-semibold', tone)}>{value}</p>
              </div>
            ))}
          </Card>
          {bank && <BankCard data={bank} />}
        </div>
      )}

      {summary && (
        <section className="space-y-3">
          <SectionTitle
            aside={
              <span
                className={cn(
                  'inline-flex items-center gap-1',
                  pctOk ? 'text-primary' : 'text-warning',
                )}
              >
                Total {summary.totalPct}%
                {pctOk ? (
                  <Check className="size-3.5" aria-hidden />
                ) : (
                  <AlertTriangle className="size-3.5" aria-hidden />
                )}
              </span>
            }
          >
            Pos budget
          </SectionTitle>
          <div className="grid gap-4 md:grid-cols-2">
            {POS_ORDER.map((p) => (
              <PosCard
                key={p}
                data={summary.pos[p]}
                to={`/keuangan/pembagian/${p.toLowerCase()}?bulan=${month}`}
              />
            ))}
            <PosCard data={summary.pos.overload} />
          </div>
        </section>
      )}

      {summary && (
        <div className="grid gap-4 md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className="space-y-3">
            <SectionTitle aside="dalam ribuan">Makan per hari</SectionTitle>
            <MealGrid month={month} meals={summary.mealsPerDay} today={todayKey()} />
          </section>
          <section className="space-y-3">
            <p className="text-xs text-muted-foreground md:pt-1">
              Jika pos {summary.pos.B.pct}% sudah penuh, kelebihannya otomatis masuk ke Overload.
            </p>
            <Card className="flex items-center gap-3 p-4">
              <IconBox>
                <Archive />
              </IconBox>
              <div className="min-w-0 flex-1">
                <p>Tidak dihitung</p>
                <p className="text-sm text-muted-foreground">Demi kewarasan, tidak masuk bulanan</p>
              </div>
              <span className="tabular text-sm font-medium">{formatRupiah(summary.excluded)}</span>
            </Card>
          </section>
        </div>
      )}

      {budget && <AturPembagianDialog open={open} onOpenChange={setOpen} budget={budget} />}
    </ModulePageLayout>
  )
}
