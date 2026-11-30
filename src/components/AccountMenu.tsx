import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ChevronDown, LogOut, type LucideIcon } from 'lucide-react'
import { Avatar } from '@/components/ui'
import { cn } from '@/lib/utils'

type MenuItem = { to: string; label: string; icon: LucideIcon }

export function AccountMenu({
  name,
  email,
  color,
  size = 34,
  compact = false,
  bare = false,
  placement = 'above',
  items,
  onLogout,
  onNavigate,
  footer,
  className,
}: {
  name: string
  email: string
  color?: string
  size?: number
  compact?: boolean
  bare?: boolean
  placement?: 'above' | 'right'
  items: MenuItem[]
  onLogout: () => void
  onNavigate?: () => void
  footer?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    if (placement === 'right') {
      setStyle({
        position: 'fixed',
        left: rect.right + 8,
        bottom: Math.max(8, window.innerHeight - rect.bottom),
        width: 224,
        visibility: 'visible',
      })
    } else {
      setStyle({
        position: 'fixed',
        left: Math.max(8, Math.min(rect.left, window.innerWidth - 232)),
        bottom: Math.max(8, window.innerHeight - rect.top + 8),
        width: Math.max(rect.width, 224),
        visibility: 'visible',
      })
    }
  }, [placement])

  useEffect(() => {
    if (!open) return
    updatePosition()
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('scroll', updatePosition, true)
    window.addEventListener('resize', updatePosition)
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      window.removeEventListener('scroll', updatePosition, true)
      window.removeEventListener('resize', updatePosition)
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, updatePosition])

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="menu"
        aria-expanded={open}
        title={compact || bare ? 'Akun' : undefined}
        aria-label={compact || bare ? 'Akun' : undefined}
        className={cn(
          bare
            ? 'rounded-full transition-transform hover:scale-105'
            : 'flex w-full items-center rounded-xl border border-line bg-bg p-2 text-left transition-colors hover:bg-surface',
          !bare && (compact ? 'justify-center' : 'gap-2.5'),
          className,
        )}
      >
        <Avatar name={name} color={color} size={size} />
        {!bare && !compact && (
          <>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-display text-sm font-extrabold">{name}</span>
              <span className="block truncate text-xs text-muted">{email}</span>
            </span>
            <ChevronDown size={14} className={cn('shrink-0 text-muted transition-transform', open && 'rotate-180')} />
          </>
        )}
      </button>

      {!bare && (
        <button
          type="button"
          onClick={() => { setOpen(false); onLogout() }}
          aria-label="Keluar"
          className={cn(
            'mt-1.5 flex w-full items-center rounded-xl text-xs font-bold text-danger transition-colors hover:bg-danger/10',
            compact ? 'justify-center py-1.5' : 'gap-2 px-2.5 py-1.5',
          )}
        >
          <LogOut size={14} /> {!compact && 'Keluar'}
        </button>
      )}

      {open && createPortal(
        <div ref={menuRef} style={style} role="menu" className="z-[80] rounded-2xl border border-line bg-surface p-1.5 shadow-modal">
          {items.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to + item.label}
                to={item.to}
                role="menuitem"
                onClick={() => { setOpen(false); onNavigate?.() }}
                className="flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-muted transition-colors hover:bg-accent-soft/60 hover:text-ink"
              >
                <Icon size={15} /> {item.label}
              </Link>
            )
          })}
          <div className="h-1" />
          <button
            type="button"
            role="menuitem"
            onClick={() => { setOpen(false); onLogout() }}
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger/10"
          >
            <LogOut size={15} /> Keluar
          </button>
          {footer && <p className="px-2.5 pb-1 pt-1.5 text-[10px] text-muted">{footer}</p>}
        </div>,
        document.body,
      )}
    </>
  )
}
