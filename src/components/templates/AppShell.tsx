import type { ReactNode } from 'react'
import { BottomNav, type NavItem } from '@/components/organisms/BottomNav'
import { SideNav } from '@/components/organisms/SideNav'

export function AppShell({
  nav,
  tagline,
  children,
}: {
  nav: NavItem[]
  tagline: string
  children: ReactNode
}) {
  return (
    <div className="min-h-svh">
      <SideNav items={nav} tagline={tagline} />
      <main className="px-4 pt-4 pb-28 md:ml-[74px] md:px-6 md:pt-8 md:pb-10 xl:ml-60 xl:px-8">
        {children}
      </main>
      <BottomNav items={nav} />
    </div>
  )
}
