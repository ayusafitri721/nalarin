import type { ThemeState } from '@/types'

function isDark(theme: ThemeState): boolean {
  return theme.mode === 'dark' || (theme.mode === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
}

export function syncThemeColor(theme: ThemeState) {
  const dark = isDark(theme)
  const color = dark ? '#17152b' : theme.accent

  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    const media = meta.getAttribute('media') ?? ''
    if (media.includes('dark')) meta.setAttribute('content', dark ? '#17152b' : color)
    else if (media.includes('light')) meta.setAttribute('content', dark ? '#17152b' : color)
    else meta.setAttribute('content', color)
  })
  document.querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')?.setAttribute('content', dark ? 'black-translucent' : 'default')

  const manifest = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (manifest) {
    const href = `/manifest.webmanifest?theme=${encodeURIComponent(color)}&dark=${dark ? 1 : 0}`
    if (manifest.getAttribute('href') !== href) manifest.setAttribute('href', href)
  }
}
