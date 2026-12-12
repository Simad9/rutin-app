import { Menu } from 'lucide-react'
import { Outlet } from 'react-router'
import type { NavItem } from '@/components/organisms/BottomNav'
import { AppShell } from '@/components/templates/AppShell'
import { useApplyTheme } from '@/core/settings/settings'
import { useActiveModules } from './modules'

export default function RootLayout() {
  useApplyTheme()
  const active = useActiveModules()
  const nav: NavItem[] = [
    ...active.flatMap((m) =>
      m.nav.map((item) => ({
        to: item.path ? `/${m.id}/${item.path}` : `/${m.id}`,
        label: item.label,
        icon: item.icon,
      })),
    ),
    { to: '/lainnya', label: 'Lainnya', icon: Menu },
  ]

  return (
    <AppShell nav={nav} tagline={active[0]?.tagline ?? 'Kebiasaan harian'}>
      <Outlet />
    </AppShell>
  )
}
