import { useState } from 'react'
import { ListGroup, ListRow } from '@/components/molecules/ListRow'
import { SectionTitle } from '@/components/molecules/SectionTitle'
import { NameAmountDialog } from '@/components/organisms/NameAmountDialog'
import { ModulePageLayout } from '@/components/templates/ModulePageLayout'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { PlannedPayment } from '../db'
import { removeRow, savePlannedPayment } from '../lib/actions'
import { monthLabel } from '../lib/dates'
import { useBankSummary, useBudgetMonth, usePlannedPayments, useSelectedMonth } from '../lib/hooks'

export default function RencanaPage() {
  const month = useSelectedMonth()
  const budget = useBudgetMonth(month)
  const payments = usePlannedPayments(month)
  const bank = useBankSummary(month)
  const [editing, setEditing] = useState<PlannedPayment | null>(null)
  const [open, setOpen] = useState(false)
  const total = payments?.reduce((s, p) => s + p.amount, 0) ?? 0

  const openWith = (row: PlannedPayment | null) => {
    setEditing(row)
    setOpen(true)
  }

  return (
    <ModulePageLayout
      eyebrow={<span className="capitalize">{monthLabel(month)}</span>}
      title="Rencana pembayaran"
    >
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_380px]">
        {bank && budget && (
          <Card className="h-fit space-y-2 p-4 xl:order-2">
            {[
              ['Total uang di bank', bank.totalMoney],
              ['− Budget bulanan', budget.total_budget],
              ['− Rencana pembayaran', bank.planned],
            ].map(([label, value]) => (
              <div
                key={label}
                className="tabular flex justify-between text-sm text-muted-foreground"
              >
                <span>{label}</span>
                <span className="text-foreground">{formatRupiah(Number(value))}</span>
              </div>
            ))}
            <div className="tabular flex justify-between border-t pt-3 font-semibold">
              <span>Potong uang</span>
              <span className={cn('text-lg', bank.cut < 0 ? 'text-warning' : 'text-primary')}>
                {formatRupiah(bank.cut)}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Boleh minus, karena sebagian uang disimpan di dana lain.
            </p>
          </Card>
        )}

        <section className="space-y-3 xl:order-1">
          <SectionTitle aside={`Total ${formatRupiah(total)}`}>Daftar bulan ini</SectionTitle>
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
              <p className="text-sm text-muted-foreground">Belum ada rencana bulan ini.</p>
            )
          )}
          <Button variant="secondary" className="w-full xl:w-auto" onClick={() => openWith(null)}>
            + Tambah rencana
          </Button>
        </section>
      </div>

      <NameAmountDialog
        open={open}
        onOpenChange={setOpen}
        title={editing ? 'Ubah rencana' : 'Tambah rencana'}
        initial={editing && { name: editing.name, amount: editing.amount }}
        onSave={(v) => savePlannedPayment(month, { id: editing?.id, ...v })}
        onDelete={editing ? () => removeRow('planned_payments', editing.id) : undefined}
      />
    </ModulePageLayout>
  )
}
