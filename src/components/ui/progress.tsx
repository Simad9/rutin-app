import { cn } from '@/core/lib/utils'

function Progress({
  value,
  max,
  label,
  className,
}: {
  value: number
  max: number
  label?: string
  className?: string
}) {
  const ratio = max > 0 ? value / max : 0
  const width = Math.min(Math.max(ratio, 0), 1) * 100
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={Math.max(value, 0)}
      className={cn('h-2 w-full overflow-hidden rounded-full bg-muted', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-200 ease-out',
          ratio > 1 ? 'bg-destructive' : 'bg-primary',
        )}
        style={{ width: `${width}%` }}
      />
    </div>
  )
}

export { Progress }
