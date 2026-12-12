import { createBrowserRouter, Navigate } from 'react-router'
import NotFoundPage from './NotFoundPage'
import RootLayout from './RootLayout'
import { modules } from './modules'

const firstModule = modules[0]

export const router = createBrowserRouter([
  {
    path: '/',
    Component: RootLayout,
    children: [
      // Buka app langsung ke modul pertama (jurnal hari ini)
      {
        index: true,
        element: <Navigate to={firstModule ? `/${firstModule.id}` : '/pengaturan'} replace />,
      },
      ...modules.map((m) => ({ path: m.id, children: m.routes })),
      {
        path: 'pengaturan',
        lazy: async () => ({ Component: (await import('@/core/settings/SettingsPage')).default }),
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
