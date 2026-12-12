import { ChevronRight, Landmark } from 'lucide-react'
import { Link } from 'react-router'
import { Card, IconBox } from '@/components/ui/card'
import { formatRupiahCents } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import type { BankSummary } from '../lib/budget'

export function BankCard({ data, className }: { data: BankSummary; className?: string }) {
  return (
    <Link to="/lainnya/keuangan/saldo-bank" className={cn('block rounded-md', className)}>
      <Card className="flex items-center gap-3 p-4 hover:bg-muted/40">
        <IconBox>
          <Landmark />
        </IconBox>
        <div className="min-w-0 flex-1">
          <p className="text-xs text-muted-foreground">Uang di bank</p>
          <p className="tabular text-lg font-medium">{formatRupiahCents(data.totalMoney)}</p>
          {data.holds > 0 && (
            <p className={cn('tabular text-xs', data.saved < 0 ? 'text-warning' : 'text-primary')}>
              Uang save tinggal {formatRupiahCents(data.saved)}
            </p>
          )}
        </div>
        <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
      </Card>
    </Link>
  )
}
