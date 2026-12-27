import type { ReactNode } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { useAdminThemeStore } from '@/store/useAdminThemeStore'
import { isAdminPath } from '@/lib/themeApplier'
import { hueFromHex, cn } from '@/lib/utils'

export function ProfileBanner({ children, className }: { children: ReactNode; className?: string }) {
  const userAccent = useAppStore((state) => state.theme.accent)
  const adminAccent = useAdminThemeStore((state) => state.theme.accent)
  const accent = isAdminPath() ? adminAccent : userAccent
  const hueShift = hueFromHex(accent) - 275

  return (
    <div className={cn('relative overflow-hidden', className)}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: "url('/assets/evenlyns/bg-profil-senja.svg')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: `hue-rotate(${hueShift}deg) saturate(1.08)`,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(90deg, color-mix(in srgb, var(--accent) 48%, #153382), color-mix(in srgb, var(--accent) 20%, #153382))',
          opacity: 0.74,
        }}
        aria-hidden="true"
      />
      <div className="relative flex flex-wrap items-center justify-between gap-4 px-5 py-7 md:px-7">
        {children}
      </div>
    </div>
  )
}
