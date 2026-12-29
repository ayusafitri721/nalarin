import { StrictMode, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, useLocation } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { IconContext } from '@phosphor-icons/react'
import App from '@/App'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { ToastHost } from '@/components/ui'
import { StreakPopup } from '@/components/StreakPopup'
import { InstallPrompt } from '@/components/InstallPrompt'
import { NotificationBridge } from '@/components/NotificationBridge'
import { FriendNotificationBridge } from '@/components/FriendNotificationBridge'
import { registerServiceWorker } from '@/lib/pwa'
import { applyThemeToDocument, isAdminPath } from '@/lib/themeApplier'
import { useAppStore } from '@/store/useAppStore'
import { useAdminThemeStore } from '@/store/useAdminThemeStore'
import '@/index.css'

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1 } },
})

function ThemeSync() {
  const userTheme = useAppStore((s) => s.theme)
  const adminTheme = useAdminThemeStore((s) => s.theme)
  const { pathname } = useLocation()
  useEffect(() => {
    const apply = () => {
      if (isAdminPath()) applyThemeToDocument(adminTheme, 'admin')
      else applyThemeToDocument(userTheme, 'user')
    }
    apply()
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    media.addEventListener('change', apply)
    return () => media.removeEventListener('change', apply)
  }, [pathname, userTheme, adminTheme])
  return null
}

registerServiceWorker()

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <StrictMode>
      <IconContext.Provider value={{ weight: 'duotone' }}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <ThemeSync />
            <App />
            <ToastHost />
            <StreakPopup />
            <NotificationBridge />
            <FriendNotificationBridge />
            <InstallPrompt />
          </BrowserRouter>
        </QueryClientProvider>
      </IconContext.Provider>
    </StrictMode>
  </ErrorBoundary>,
)
