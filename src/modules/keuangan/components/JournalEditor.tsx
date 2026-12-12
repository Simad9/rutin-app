import { Cloud } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { useSyncStatus } from '@/core/sync/status'
import { saveJournal } from '../lib/actions'

const SAVE_DELAY = 600
const SYNC_TEXT = {
  local: 'tersimpan di perangkat',
  syncing: 'menyinkron',
  synced: 'tersinkron',
  error: 'sinkron gagal, dicoba lagi',
} as const

export function JournalEditor({
  date,
  initialText,
  isToday,
}: {
  date: string
  initialText: string
  isToday: boolean
}) {
  const [text, setText] = useState(initialText)
  const [saving, setSaving] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const latest = useRef({ date, text: initialText, dirty: false })
  const status = useSyncStatus((s) => s.status)

  useEffect(
    () => () => {
      clearTimeout(timer.current)
      if (latest.current.dirty) void saveJournal(latest.current.date, latest.current.text)
    },
    [],
  )

  const onChange = (value: string) => {
    setText(value)
    latest.current = { date, text: value, dirty: true }
    setSaving(true)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      latest.current.dirty = false
      void saveJournal(date, value).finally(() => setSaving(false))
    }, SAVE_DELAY)
  }

  const label = saving
    ? 'Menyimpan…'
    : isToday
      ? `Tersimpan · ${SYNC_TEXT[status]}`
      : 'Diedit · hitungan bulan ikut diperbarui'

  return (
    <div className="space-y-3">
      <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
        <Cloud className="size-3.5" aria-hidden />
        <span aria-live="polite">{label}</span>
      </span>
      <div className="rounded-md border border-primary/70 bg-card p-4 focus-within:border-primary">
        <Textarea
          aria-label="Tulis jurnal pengeluaran"
          value={text}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Contoh: siang makan ayam bakar 17 ribu, terus jajan molen 5 ribu"
          className="min-h-36 resize-none border-0 bg-transparent p-0 text-base leading-relaxed focus-visible:ring-0 md:min-h-52"
        />
        <p className="mt-2 text-xs text-muted-foreground">
          Tulis bebas. Angka dibaca dalam ribuan.
        </p>
      </div>
    </div>
  )
}
