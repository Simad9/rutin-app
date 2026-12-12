import type { ReactNode } from 'react'
import { SyncStatusBadge } from '@/components/molecules/SyncStatusBadge'
import { BottomNav, type NavItem } from '@/components/organisms/BottomNav'

/** Kerangka seluruh app: header kecil, konten, navigasi bawah. */
export function AppShell({ nav, children }: { nav: NavItem[]; children: ReactNode }) {
  return (
    <div className="min-h-svh pb-20">
      <header className="mx-auto flex max-w-lg items-center justify-between px-4 py-3">
        <span className="font-semibold">Rutin</span>
        <SyncStatusBadge />
      </header>
      <main className="mx-auto max-w-lg px-4">{children}</main>
      <BottomNav items={nav} />
    </div>
  )
}
