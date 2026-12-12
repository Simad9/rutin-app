import type * as React from 'react'
import { Input } from '@/components/ui/input'

const grouping = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

export function AmountInput({
  value,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'type'> & {
  value: number
  onValueChange: (value: number) => void
}) {
  return (
    <Input
      inputMode="numeric"
      autoComplete="off"
      className="tabular"
      value={`Rp${grouping.format(value)}`}
      onChange={(e) => {
        const digits = e.target.value.replace(/\D/g, '')
        onValueChange(digits ? Number(digits) : 0)
      }}
      {...props}
    />
  )
}
