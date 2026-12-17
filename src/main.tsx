import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { router } from '@/app/router'
import { initAppDatabase, startModules } from '@/app/db'
import { installErrorHandlers } from '@/core/errors/errorLog'
import { initPwa } from '@/core/pwa/pwa'
import { PwaToast } from '@/core/pwa/PwaToast'
import { startSyncLoop } from '@/core/sync/sync'
import './index.css'

installErrorHandlers()
initAppDatabase()
startSyncLoop()
void startModules()
initPwa()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
    <PwaToast />
  </StrictMode>,
)
