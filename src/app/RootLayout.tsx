import { Settings } from 'lucide-react'
import { Outlet } from 'react-router'
import type { NavItem } from '@/components/organisms/BottomNav'
import { AppShell } from '@/components/templates/AppShell'
import { useApplyTheme, useSettings } from '@/core/settings/settings'
import { modules } from './modules'

export default function RootLayout() {
  useApplyTheme()
  const { enabled_modules } = useSettings()

  const active = enabled_modules.length
    ? modules.filter((m) => enabled_modules.includes(m.id))
    : modules
  const nav: NavItem[] = [
    ...active.map((m) => ({ to: `/${m.id}`, label: m.name, icon: m.icon })),
    { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
  ]

  return (
    <AppShell nav={nav}>
      <Outlet />
    </AppShell>
  )
}
