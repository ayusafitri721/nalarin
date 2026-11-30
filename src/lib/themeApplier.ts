import { darkenColor, readableTextColor } from '@/lib/utils'
import { syncThemeColor } from '@/lib/themeColor'
import type { ThemeState } from '@/types'

export const defaultTheme: ThemeState = {
  mode: 'light',
  accent: '#7563E8',
  density: 'comfortable',
  backgroundStyle: 'minimal',
}

const publicPaths = [
  '/', '/jelajahi', '/fitur', '/tentang', '/masuk', '/daftar',
  '/lupa-password', '/reset-password', '/verifikasi-email', '/privasi', '/ketentuan',
]

export function isAdminPath(): boolean {
  return typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')
}

export function applyThemeToDocument(theme: ThemeState, scope: 'user' | 'admin' = 'user') {
  if (typeof document === 'undefined') return
  const adminPath = isAdminPath()
  if (scope === 'user' && adminPath) return
  if (scope === 'admin' && !adminPath) return

  const applied = scope === 'user' && publicPaths.includes(window.location.pathname) ? defaultTheme : theme
  const root = document.documentElement
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  root.dataset.theme = applied.mode === 'dark' || (applied.mode === 'system' && systemDark) ? 'dark' : 'light'
  root.dataset.density = applied.density
  root.dataset.bg = applied.backgroundStyle
  root.style.setProperty('--accent', applied.accent)
  root.style.setProperty('--accent-hover', darkenColor(applied.accent))
  root.style.setProperty('--accent-on', readableTextColor(applied.accent))
  syncThemeColor(applied)
}
