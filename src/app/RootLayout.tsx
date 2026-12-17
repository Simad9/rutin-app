import { Menu } from 'lucide-react'
import { Navigate, Outlet } from 'react-router'
import type { NavItem } from '@/components/organisms/BottomNav'
import { AppShell } from '@/components/templates/AppShell'
import { useApplyTheme } from '@/core/settings/settings'
import { authEnabled, useAuth } from '@/core/sync/auth'
import { useActiveModules } from './modules'

export default function RootLayout() {
  useApplyTheme()
  const active = useActiveModules()
  const { ready, email } = useAuth()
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

  // Wajib login supaya data selalu milik satu akun. Sesi tersimpan di browser,
  // jadi tetap bisa dibuka offline setelah login sekali.
  if (authEnabled && !ready) return null
  if (authEnabled && !email) return <Navigate to="/masuk" replace />

  return (
    <AppShell nav={nav} tagline={active[0]?.tagline ?? 'Kebiasaan harian'}>
      <Outlet />
    </AppShell>
  )
}
