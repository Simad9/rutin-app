import { format, parseISO } from 'date-fns'
import { CalendarSearch } from 'lucide-react'
import { useState } from 'react'
import { id } from 'react-day-picker/locale'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { todayKey } from '@/core/lib/format'

export function DatePickerButton({ value }: { value: string }) {
  const [open, setOpen] = useState(false)
  const navigate = useNavigate()
  const today = todayKey()
  const selected = parseISO(value)
  const [month, setMonth] = useState(selected)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Pilih tanggal" className="bg-muted">
          <CalendarSearch className="size-5" strokeWidth={1.75} />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <Calendar
          mode="single"
          locale={id}
          selected={selected}
          month={month}
          onMonthChange={setMonth}
          endMonth={parseISO(today)}
          disabled={{ after: parseISO(today) }}
          className="[--cell-size:--spacing(10)]"
          onSelect={(date) => {
            if (!date) return
            const next = format(date, 'yyyy-MM-dd')
            setOpen(false)
            navigate(next === today ? '/keuangan' : `/keuangan/jurnal/${next}`)
          }}
        />
      </PopoverContent>
    </Popover>
  )
}
