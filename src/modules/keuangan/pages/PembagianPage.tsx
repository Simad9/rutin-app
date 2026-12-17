import { Archive, ChevronRight, Check, Pencil, AlertTriangle } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card, IconBox } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatRupiah, todayKey } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import { AturPembagianDialog } from '../components/AturPembagianDialog'
import { ItemsDialog } from '../components/ItemsDialog'
import { BankCard } from '../components/BankCard'
import { MealGrid } from '../components/MealGrid'
import { PosCard } from '../components/PosCard'
import { POS_ORDER } from '../lib/budget'
import { MonthSwitcher } from '../components/MonthSwitcher'
import { monthName } from '../lib/dates'
import { useBankSummary, useMonthSummary, useSelectedMonth } from '../lib/hooks'

export default function PembagianPage() {
  const month = useSelectedMonth()
  const { budget, summary, entries, categories } = useMonthSummary(month)
  const [showExcluded, setShowExcluded] = useState(false)
  const bank = useBankSummary()
  const [open, setOpen] = useState(false)
  const pctOk = summary ? Math.abs(summary.totalPct - 100) < 0.001 : true

  return (
    <ModulePageLayout
      eyebrow={<MonthSwitcher month={month} path="/keuangan/pembagian" />}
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
          <Card className="flex h-full flex-col gap-3 p-4">
            <p className="text-sm text-muted-foreground">Sisa budget {monthName(month)}</p>
            <p
              className={cn(
                'tabular text-3xl font-semibold',
                summary.rest < 0 && 'text-destructive',
              )}
            >
              {formatRupiah(summary.rest)}
            </p>
            <Progress value={summary.used} max={summary.budget} label="Budget terpakai" />
            <dl className="tabular mt-auto grid grid-cols-2 gap-2 border-t pt-3 text-sm">
              {[
                ['Budget', formatRupiah(summary.budget)],
                ['Terpakai', formatRupiah(summary.used)],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="truncate font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          {bank && <BankCard data={bank} className="h-full" />}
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
                className="h-full"
                data={summary.pos[p]}
                to={`/keuangan/pembagian/${p.toLowerCase()}?bulan=${month}`}
              />
            ))}
            <button
              type="button"
              className="block h-full w-full rounded-md text-left"
              onClick={() => setShowExcluded(true)}
            >
              <Card className="flex h-full items-center gap-3 p-4 hover:bg-muted/40">
                <IconBox>
                  <Archive />
                </IconBox>
                <div className="min-w-0 flex-1">
                  <p>Tidak dihitung</p>
                  <p className="text-sm text-muted-foreground">
                    Demi kewarasan, tidak masuk bulanan · {summary.excludedItems.length} item
                  </p>
                </div>
                <span className="tabular text-sm font-medium">
                  {formatRupiah(summary.excluded)}
                </span>
                <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
              </Card>
            </button>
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
            <Link
              to={`/keuangan/jurnal?bulan=${month}`}
              className="inline-flex min-h-11 items-center text-sm text-primary hover:underline"
            >
              Lihat jurnal bulan ini
            </Link>
          </section>
        </div>
      )}

      {summary && entries && categories && (
        <ItemsDialog
          open={showExcluded}
          onOpenChange={setShowExcluded}
          title="Tidak dihitung"
          description="Pindahkan pengeluaran ke sini dari halaman pos: ketuk kategorinya, lalu “Tidak dihitung”. Ketuk “Hitung lagi” untuk mengembalikannya."
          empty="Belum ada pengeluaran yang dipisah."
          excluded
          items={summary.excludedItems}
          entries={entries}
          categories={categories}
        />
      )}
      {budget && <AturPembagianDialog open={open} onOpenChange={setOpen} budget={budget} />}
    </ModulePageLayout>
  )
}
