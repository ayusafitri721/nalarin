import type { ReactNode } from 'react'
import { useAppStore } from '@/store/useAppStore'
import { cn, hueFromHex } from '@/lib/utils'

export const focusBackgrounds = [
  { id: 'senja', label: 'Senja', file: 'bg-fokus-1-senja.svg', baseHue: 330 },
  { id: 'malam', label: 'Malam', file: 'bg-fokus-2-malam.svg', baseHue: 245 },
  { id: 'taman', label: 'Taman', file: 'bg-fokus-3-taman.svg', baseHue: 130 },
  { id: 'hujan', label: 'Hujan', file: 'bg-fokus-4-hujan.svg', baseHue: 210 },
] as const

export type FocusBackgroundId = (typeof focusBackgrounds)[number]['id']

export const focusBackgroundUrl = (id: FocusBackgroundId) =>
  `/assets/evenlyns/focus/${focusBackgrounds.find((item) => item.id === id)?.file ?? focusBackgrounds[0].file}`

export function FocusBackdrop({ background, children, className, bare = false }: { background: FocusBackgroundId; children: ReactNode; className?: string; bare?: boolean }) {
  const accent = useAppStore((state) => state.theme.accent)
  const preset = focusBackgrounds.find((item) => item.id === background) ?? focusBackgrounds[0]
  const shift = hueFromHex(accent) - preset.baseHue

  return (
    <div className={cn('relative overflow-hidden', !bare && 'rounded-2xl border border-line', className)}>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `url('${focusBackgroundUrl(background)}')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: `hue-rotate(${shift}deg) saturate(1.05)`,
        }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-0"
        style={{ background: 'linear-gradient(180deg, color-mix(in srgb, var(--accent) 16%, transparent), color-mix(in srgb, var(--bg) 72%, transparent))' }}
        aria-hidden="true"
      />
      <div className="relative">{children}</div>
    </div>
  )
}
