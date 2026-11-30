import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { applyThemeToDocument, defaultTheme } from '@/lib/themeApplier'
import type { ThemeState } from '@/types'

interface AdminThemeState {
  theme: ThemeState
  setThemeMode: (mode: ThemeState['mode']) => void
  setAccent: (accent: string) => void
  setDensity: (density: ThemeState['density']) => void
  setBackgroundStyle: (style: ThemeState['backgroundStyle']) => void
  resetTheme: () => void
  applyTheme: () => void
}

export const useAdminThemeStore = create<AdminThemeState>()(
  persist(
    (set, get) => ({
      theme: defaultTheme,
      setThemeMode: (mode) => {
        const theme = { ...get().theme, mode }
        set({ theme })
        applyThemeToDocument(theme, 'admin')
      },
      setAccent: (accent) => {
        const theme = { ...get().theme, accent }
        set({ theme })
        applyThemeToDocument(theme, 'admin')
      },
      setDensity: (density) => {
        const theme = { ...get().theme, density }
        set({ theme })
        applyThemeToDocument(theme, 'admin')
      },
      setBackgroundStyle: (backgroundStyle) => {
        const theme = { ...get().theme, backgroundStyle }
        set({ theme })
        applyThemeToDocument(theme, 'admin')
      },
      resetTheme: () => {
        set({ theme: defaultTheme })
        applyThemeToDocument(defaultTheme, 'admin')
      },
      applyTheme: () => applyThemeToDocument(get().theme, 'admin'),
    }),
    { name: 'nalarin-admin-theme', version: 1 },
  ),
)
