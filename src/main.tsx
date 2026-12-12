import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { registerSW } from 'virtual:pwa-register'
import { router } from '@/app/router'
import { initAppDatabase } from '@/app/db'
import { installErrorHandlers } from '@/core/errors/errorLog'
import { startSyncLoop } from '@/core/sync/sync'
import './index.css'

installErrorHandlers()
initAppDatabase()
startSyncLoop()
registerSW({ immediate: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>,
)
