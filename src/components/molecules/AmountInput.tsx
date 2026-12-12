import { useState } from 'react'
import type * as React from 'react'
import { Input } from '@/components/ui/input'

const grouping = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

function toText(value: number, decimals: number) {
  if (!decimals) return `Rp${grouping.format(value)}`
  const [int = '0', frac = ''] = value.toFixed(decimals).split('.')
  const trimmed = frac.replace(/0+$/, '')
  return `Rp${grouping.format(Number(int))}${trimmed ? `,${trimmed}` : ''}`
}

function parse(text: string, decimals: number) {
  if (!decimals) {
    const digits = text.replace(/\D/g, '')
    const value = digits ? Number(digits) : 0
    return { value, text: toText(value, 0) }
  }
  const [intPart = '', ...rest] = text.replace(/[^\d,]/g, '').split(',')
  const int = Number(intPart || '0')
  if (rest.length === 0) return { value: int, text: toText(int, 0) }
  const frac = rest.join('').slice(0, decimals)
  return { value: Number(`${int}.${frac || '0'}`), text: `Rp${grouping.format(int)},${frac}` }
}

export function AmountInput({
  value,
  onValueChange,
  decimals = 0,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number
  onValueChange: (value: number) => void
  decimals?: number
}) {
  const [draft, setDraft] = useState<{ value: number; text: string } | null>(null)
  const text = draft && draft.value === value ? draft.text : toText(value, decimals)
  return (
    <Input
      inputMode={decimals ? 'decimal' : 'numeric'}
      autoComplete="off"
      className="tabular"
      value={text}
      onChange={(e) => {
        const next = parse(e.target.value, decimals)
        setDraft(next)
        onValueChange(next.value)
      }}
      {...props}
    />
  )
}
