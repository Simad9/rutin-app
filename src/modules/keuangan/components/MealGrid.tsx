import { Card } from '@/components/ui/card'
import { cn } from '@/core/lib/utils'
import { daysIn } from '../lib/dates'
import { formatRibu } from '../lib/parser'

export function MealGrid({
  month,
  meals,
  today,
  className,
}: {
  month: string
  meals: Record<number, number>
  today: string
  className?: string
}) {
  const days = Array.from({ length: daysIn(month) }, (_, i) => i + 1)
  const todayDay = today.startsWith(month) ? Number(today.slice(8, 10)) : 0
  return (
    <Card className={cn('p-3', className)}>
      <ol className="grid grid-cols-7 gap-1.5 md:grid-cols-[repeat(auto-fill,minmax(42px,1fr))]">
        {days.map((day) => {
          const value = meals[day]
          const isToday = day === todayDay
          return (
            <li
              key={day}
              className={cn(
                'flex flex-col items-center rounded-sm border border-transparent py-1.5 text-center',
                value ? 'bg-muted' : 'bg-muted/40 text-muted-foreground',
                isToday && 'border-primary',
              )}
            >
              <span className="text-[11px] text-muted-foreground">{day}</span>
              <span className="tabular text-sm font-medium">{value ? formatRibu(value) : '–'}</span>
            </li>
          )
        })}
      </ol>
    </Card>
  )
}
