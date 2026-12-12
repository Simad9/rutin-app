import type { ReactNode } from 'react'

/** Kerangka satu halaman: judul + aksi opsional + isi. */
export function ModulePageLayout({
  title,
  actions,
  children,
}: {
  title: string
  actions?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="space-y-6 py-2">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold">{title}</h1>
        {actions}
      </div>
      {children}
    </div>
  )
}
