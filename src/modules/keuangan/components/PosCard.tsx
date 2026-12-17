import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { formatRupiah } from '@/core/lib/format'
import { cn } from '@/core/lib/utils'
import { POS_META, type PosSummary } from '../lib/budget'

export function PosCard({
  data,
  to,
  className,
}: {
  data: PosSummary
  to?: string
  className?: string
}) {
  const meta = POS_META[data.pos]
  const body = (
    <Card
      className={cn(
        'flex flex-col gap-3 p-4 transition-colors',
        to && 'hover:bg-muted/40',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-lg font-medium">{meta.label}</h3>
        <span className="tabular shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs">
          {data.pct}% · {formatRupiah(data.allocation)}
        </span>
      </div>
      <Progress value={data.used} max={data.allocation} label={`Terpakai ${meta.label}`} />
      <div className="tabular flex justify-between gap-2 text-sm">
        <span className="text-muted-foreground">Terpakai {formatRupiah(data.used)}</span>
        <span className={cn('font-medium', data.rest < 0 && 'text-destructive')}>
          Sisa {formatRupiah(data.rest)}
        </span>
      </div>
    </Card>
  )
  return to ? (
    <Link to={to} className={cn('block rounded-md', className)}>
      {body}
    </Link>
  ) : (
    body
  )
}
