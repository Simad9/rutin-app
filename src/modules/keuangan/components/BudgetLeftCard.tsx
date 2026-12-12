import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { MonthSummary } from '../lib/budget'
import { monthName } from '../lib/dates'

export function BudgetLeftCard({ month, summary }: { month: string; summary: MonthSummary }) {
  return (
    <Link to={`/keuangan/pembagian?bulan=${month}`} className="block rounded-md">
      <Card className="space-y-3 p-4 hover:bg-muted/40">
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Sisa budget {monthName(month)}</span>
          <ChevronRight className="size-4" aria-hidden />
        </div>
        <p className={cn('tabular text-3xl font-semibold', summary.rest < 0 && 'text-destructive')}>
          {formatRupiah(summary.rest)}
        </p>
        <Progress value={summary.used} max={summary.budget} label="Budget terpakai" />
        <p className="tabular text-xs text-muted-foreground">
          Terpakai {formatRupiah(summary.used)} dari {formatRupiah(summary.budget)}
        </p>
      </Card>
    </Link>
  )
}
