import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { CaretDown, MagnifyingGlass, X } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { cn } from '@/lib/utils'

export type SelectOption = { value: string; label: string }

export function Select({
  value,
  onChange,
  options,
  label,
  placeholder = 'Pilih...',
  className,
  searchable = false,
  disabled = false,
  id,
}: {
  value: string
  onChange: (value: string) => void
  options: SelectOption[]
  label: string
  placeholder?: string
  className?: string
  searchable?: boolean
  disabled?: boolean
  id?: string
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [style, setStyle] = useState<CSSProperties>({ visibility: 'hidden' })
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  const updatePosition = useCallback(() => {
    const rect = buttonRef.current?.getBoundingClientRect()
    if (!rect) return
    const width = Math.max(160, Math.min(rect.width, window.innerWidth - 24))
    setStyle({
      position: 'fixed',
      top: Math.max(8, Math.min(rect.bottom + 6, window.innerHeight - (searchable ? 320 : 260))),
      left: Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)),
      width,
      minWidth: Math.min(200, width),
      visibility: 'visible',
    })
  }, [searchable])

  useEffect(() => {
    if (!open) return
    updatePosition()
    if (searchable) window.requestAnimationFrame(() => searchRef.current?.focus())
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (buttonRef.current?.contains(target) || menuRef.current?.contains(target)) return
      setOpen(false)
      setSearch('')
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
        setSearch('')
      }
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
  }, [open, updatePosition, searchable])

  const selected = options.find((option) => option.value === value)
  const term = search.trim().toLowerCase()
  const visibleOptions = searchable && term
    ? options.filter((option) => option.label.toLowerCase().includes(term))
    : options

  const toggleOpen = () => {
    if (disabled) return
    const next = !open
    setOpen(next)
    if (!next) setSearch('')
  }

  return (
    <>
      <button
        ref={buttonRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        className={cn(
          'input flex min-w-0 items-center justify-between gap-2 text-left transition-colors',
          open && '!border-accent',
          disabled && 'cursor-not-allowed opacity-60',
          className,
        )}
      >
        <span className={cn('min-w-0 truncate', !selected && 'text-muted')}>{selected?.label ?? placeholder}</span>
        <CaretDown size={15} className={cn('shrink-0 text-muted transition-transform duration-200', open && 'rotate-180')} />
      </button>

      {open && createPortal(
        <div ref={menuRef} style={style} role="listbox" aria-label={label} className="z-[90] max-h-72 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-modal">
          {searchable && (
            <div className="sticky top-0 z-10 -mx-1.5 -mt-1.5 mb-1 border-b border-line bg-surface px-1.5 pb-2 pt-1.5">
              <div className="relative">
                <MagnifyingGlass size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={`Cari ${label.toLowerCase()}...`}
                  aria-label={`Cari ${label}`}
                  className="input !py-2 !pl-8 !pr-8 text-xs"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => { setSearch(''); searchRef.current?.focus() }}
                    aria-label="Hapus pencarian"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink"
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          )}
          {visibleOptions.length === 0 ? (
            <p className="px-3 py-4 text-center text-xs text-muted">Tidak ada hasil yang cocok.</p>
          ) : visibleOptions.map((option) => {
            const active = option.value === value
            return (
              <button
                key={option.value}
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => { onChange(option.value); setOpen(false); setSearch('') }}
                className={cn(
                  'flex min-w-0 w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors',
                  active ? 'bg-accent-soft font-bold text-ink' : 'text-muted hover:bg-accent-soft/60 hover:text-ink',
                )}
              >
                <span className="min-w-0 flex-1 break-words text-left">{option.label}</span>
                {active && <Check size={14} className="shrink-0 text-accent" />}
              </button>
            )
          })}
        </div>,
        document.body,
      )}
    </>
  )
}
