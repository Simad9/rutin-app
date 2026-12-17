import { createBrowserRouter, Navigate } from 'react-router'
import type { AuthMode } from '@/core/auth/AuthPage'
import TampilanPage from '@/core/settings/TampilanPage'
import LainnyaLayout from './LainnyaLayout'
import NotFoundPage from './NotFoundPage'
import RootLayout from './RootLayout'
import { modules } from './modules'

const firstModule = modules[0]

const authRoute = (path: string, mode: AuthMode) => ({
  path,
  lazy: async () => {
    const { default: AuthPage } = await import('@/core/auth/AuthPage')
    return { Component: () => <AuthPage mode={mode} /> }
  },
})

export const router = createBrowserRouter([
  authRoute('masuk', 'masuk'),
  authRoute('daftar', 'daftar'),
  authRoute('lupa-sandi', 'lupa'),
  authRoute('atur-sandi', 'atur'),
  {
    path: '/',
    Component: RootLayout,
    children: [
      // Buka app langsung ke modul pertama (jurnal hari ini)
      {
        index: true,
        element: <Navigate to={firstModule ? `/${firstModule.id}` : '/lainnya'} replace />,
      },
      ...modules.map((m) => ({ path: m.id, children: m.routes })),
      {
        path: 'lainnya',
        Component: LainnyaLayout,
        children: [
          ...modules.flatMap((m) =>
            m.more.map((i) => ({ path: `${m.id}/${i.path}`, lazy: i.lazy })),
          ),
          { path: 'tampilan', Component: TampilanPage },
          {
            path: 'tautan',
            lazy: async () => ({ Component: (await import('@/core/settings/TautanPage')).default }),
          },
          {
            path: 'pasang',
            lazy: async () => ({ Component: (await import('@/core/pwa/PasangPage')).default }),
          },
          {
            path: 'akun',
            lazy: async () => ({ Component: (await import('@/core/settings/AkunPage')).default }),
          },
          {
            path: 'sinkron',
            lazy: async () => ({
              Component: (await import('@/core/settings/SettingsPage')).default,
            }),
          },
        ],
      },
      { path: 'pengaturan', element: <Navigate to="/lainnya" replace /> },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
