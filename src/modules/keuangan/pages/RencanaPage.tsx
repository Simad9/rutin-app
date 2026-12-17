import { useState } from 'react'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { NameAmountDialog } from '@/components/organisms/NameAmountDialog'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatRupiah, formatRupiahCents } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { PlannedPayment } from '../db'
import { removeRow, savePlannedPayment } from '../lib/actions'
import { roundCents } from '../lib/budget'
import { MonthSwitcher } from '../components/MonthSwitcher'
import {
  useBankSummary,
  useBudgetMonth,
  usePlannedPayments,
  useSelectedMonth,
} from '../lib/hooks'

export default function RencanaPage() {
  const month = useSelectedMonth()
  const payments = usePlannedPayments(month)
  const budget = useBudgetMonth(month)
  const bank = useBankSummary()
  const [editing, setEditing] = useState<PlannedPayment | null>(null)
  const [open, setOpen] = useState(false)
  const total = payments?.reduce((s, p) => s + p.amount, 0) ?? 0

  const openWith = (row: PlannedPayment | null) => {
    setEditing(row)
    setOpen(true)
  }

  const rows: [string, string, number][] = []
  if (budget) rows.push(['Budget', formatRupiah(budget.total_budget), budget.total_budget - total])
  if (bank)
    rows.push([
      'Total uang di bank',
      formatRupiahCents(bank.totalMoney),
      roundCents(bank.totalMoney - total),
    ])

  return (
    <ModulePageLayout
      eyebrow={<MonthSwitcher month={month} path="/keuangan/rencana" />}
      title="Estimasi Pengeluaran Bulanan"
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section className="h-fit space-y-3 xl:order-2">
          <SectionTitle>Setelah estimasi</SectionTitle>
          <Card className="space-y-4 p-4">
            {rows.map(([label, value, rest]) => (
              <div key={label} className="space-y-1">
                <div className="tabular flex justify-between text-sm text-muted-foreground">
                  <span>{label}</span>
                  <span className="text-foreground">{value}</span>
                </div>
                <div className="tabular flex justify-between text-sm text-muted-foreground">
                  <span>− Estimasi</span>
                  <span className="text-foreground">{formatRupiah(total)}</span>
                </div>
                <div className="tabular flex justify-between border-t pt-2 font-semibold">
                  <span>Sisa</span>
                  <span className={cn(rest < 0 ? 'text-warning' : 'text-primary')}>
                    {formatRupiahCents(rest)}
                  </span>
                </div>
              </div>
            ))}
          </Card>
        </section>

        <section className="space-y-3 xl:order-1">
          <SectionTitle aside={`Total ${formatRupiah(total)}`}>Estimasi bulan ini</SectionTitle>
          {payments?.length ? (
            <ListGroup>
              {payments.map((p) => (
                <ListRow
                  key={p.id}
                  title={p.name}
                  value={formatRupiah(p.amount)}
                  chevron={false}
                  onClick={() => openWith(p)}
                />
              ))}
            </ListGroup>
          ) : (
            payments && (
              <p className="text-sm text-muted-foreground">Belum ada estimasi bulan ini.</p>
            )
          )}
          <Button variant="secondary" className="w-full xl:w-auto" onClick={() => openWith(null)}>
            + Tambah estimasi
          </Button>
        </section>
      </div>

      <NameAmountDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Ubah estimasi' : 'Tambah estimasi'}
        initial={editing && { name: editing.name, amount: editing.amount }}
        onSave={(v) => savePlannedPayment(month, { id: editing?.id, ...v })}
        onDelete={editing ? () => removeRow('planned_payments', editing.id) : undefined}
      />
    </ModulePageLayout>
  )
}
