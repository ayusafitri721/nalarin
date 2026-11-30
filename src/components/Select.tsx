import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'

export type SelectOption = { value: string; label: string }

export function Select({
  value,
  onChange,
  options,
  label,
  placeholder = 'Pilih...',
  className,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  label: string
  placeholder?: string
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const updatePosition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    setStyle({
      position: 'fixed',
      top: Math.min(rect.bottom + 6, window.innerHeight - 260),
      left: Math.min(rect.left, window.innerWidth - 200),
      width: rect.width,
      minWidth: 170,
      visibility: 'visible',
    })
  }, [])

  useEffect(() => {
    if (!open) return
    updatePosition()
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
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

  const selected = options.find((option) => option.value === value)

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((current) => !current)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          'input flex items-center justify-between gap-2 text-left transition-colors',
          open && '!border-accent',
          className,
        )}
      >
        <span className={cn('truncate', !selected && 'text-muted')}>{selected?.label ?? placeholder}</span>
        <ChevronDown size={15} className={cn('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open && createPortal(
        <div ref={menuRef} style={style} role="listbox" aria-label={label} className="z-[90] max-h-60 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-modal">
          {options.map((option) => {
            const active = option.value === value
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => { onChange(option.value); setOpen(false) }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors',
                  active ? 'bg-accent-soft font-bold text-ink' : 'text-muted hover:bg-accent-soft/60 hover:text-ink',
                )}
              >
                <span className="flex-1 text-left">{option.label}</span>
                {active && <Check size={14} className="text-accent" />}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </>
  )
}
