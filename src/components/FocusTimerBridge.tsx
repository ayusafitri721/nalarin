import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { DotsSixVertical, Pause, Play, Timer } from '@phosphor-icons/react'
import { ringFocusAlarm } from '@/lib/focusAlarm'
import { useAppStore } from '@/store/useAppStore'
import { useFocusStore } from '@/store/useFocusStore'

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export function FocusTimerBridge() {
  const [now, setNow] = useState(Date.now())
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null)
  const [dragging, setDragging] = useState(false)
  const dragOffset = useRef({ x: 0, y: 0 })
  const completionHandled = useRef<number | null>(null)
  const running = useFocusStore((state) => state.running)
  const endsAt = useFocusStore((state) => state.endsAt)
  const remainingSec = useFocusStore((state) => state.remainingSec)
  const durationSec = useFocusStore((state) => state.durationSec)
  const topic = useFocusStore((state) => state.topic)
  const mode = useFocusStore((state) => state.mode)
  const complete = useFocusStore((state) => state.complete)
  const pause = useFocusStore((state) => state.pause)
  const resume = useFocusStore((state) => state.resume)
  const awardXp = useAppStore((state) => state.awardXp)
  const showToast = useAppStore((state) => state.showToast)

  useEffect(() => {
    if (!running) return
    const updateTime = () => setNow(Date.now())
    const interval = window.setInterval(updateTime, 500)
    window.addEventListener('focus', updateTime)
    document.addEventListener('visibilitychange', updateTime)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', updateTime)
      document.removeEventListener('visibilitychange', updateTime)
    }
  }, [running])

  useEffect(() => {
    const syncFromOtherTab = (event: StorageEvent) => {
      if (event.key === 'evenlyns-focus') void useFocusStore.persist.rehydrate()
    }
    window.addEventListener('storage', syncFromOtherTab)
    return () => window.removeEventListener('storage', syncFromOtherTab)
  }, [])

  const remaining = running && endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : remainingSec
  const elapsed = Math.max(0, durationSec - remaining)

  useEffect(() => {
    if (!running || !endsAt || now < endsAt || completionHandled.current === endsAt) return
    completionHandled.current = endsAt
    const result = complete(topic)
    if (result.mode === 'focus') awardXp(20, `focus:${endsAt}`)
    else showToast('Istirahat selesai. Siap lanjut fokus?', 'info')

    void ringFocusAlarm().then((played) => {
      if (!played) showToast('Timer selesai, tetapi suara dering tidak dapat diputar.', 'info')
    }).catch(() => {
      showToast('Timer selesai, tetapi suara dering tidak dapat diputar.', 'info')
    })
  }, [now, running, endsAt, topic, complete, awardXp, showToast])

  const isPaused = !running && remainingSec > 0 && remainingSec < durationSec
  if (!running && !isPaused) return null

  const startDragging = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return
    const panel = event.currentTarget.closest('aside')
    if (!panel) return
    const rect = panel.getBoundingClientRect()
    dragOffset.current = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    setPosition({ left: rect.left, top: rect.top })
    setDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const moveDragging = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (!dragging) return
    const panel = event.currentTarget.closest('aside')
    const width = panel?.getBoundingClientRect().width ?? 256
    const height = panel?.getBoundingClientRect().height ?? 160
    setPosition({
      left: Math.min(Math.max(8, event.clientX - dragOffset.current.x), Math.max(8, window.innerWidth - width - 8)),
      top: Math.min(Math.max(8, event.clientY - dragOffset.current.y), Math.max(8, window.innerHeight - height - 8)),
    })
  }

  const stopDragging = (event: ReactPointerEvent<HTMLButtonElement>) => {
    setDragging(false)
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  return createPortal(
    <aside
      aria-label="Timer fokus aktif"
      className="fixed bottom-16 right-3 z-40 w-64 rounded-2xl border border-line bg-surface p-4 shadow-modal sm:bottom-6 sm:right-6"
      style={position ? { left: position.left, top: position.top, right: 'auto', bottom: 'auto' } : undefined}
    >
      <div className="flex items-center gap-3">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent">
          <Timer size={18} className={running ? 'animate-pulse' : ''} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-extrabold">{mode === 'focus' ? 'Sesi fokus' : 'Waktu istirahat'}</p>
          <p className="mt-0.5 text-[11px] text-muted">{isPaused ? 'Timer dijeda' : 'Timer sedang berjalan'}</p>
        </div>
        <button
          type="button"
          onPointerDown={startDragging}
          onPointerMove={moveDragging}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          aria-label="Geser panel timer"
          title="Geser panel timer"
          className={`grid h-8 w-8 shrink-0 touch-none place-items-center rounded-full text-muted hover:bg-accent-soft hover:text-accent ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        >
          <DotsSixVertical size={16} />
        </button>
        <button
          type="button"
          onClick={isPaused ? resume : pause}
          aria-label={isPaused ? 'Lanjutkan timer' : 'Jeda timer'}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-white transition-colors hover:bg-accent-hover"
        >
          {isPaused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-3 border-t border-line pt-3">
        <div>
          <p className="text-[10px] font-bold text-muted">Sudah berjalan</p>
          <p className="mt-1 font-display text-lg font-extrabold tabular-nums leading-none">{formatTime(elapsed)}</p>
        </div>
        <div className="text-right">
          <p className="text-[10px] font-bold text-muted">Sisa waktu</p>
          <p className="mt-1 font-display text-lg font-extrabold tabular-nums leading-none text-accent">{formatTime(remaining)}</p>
        </div>
      </div>
      <div className="mt-2 truncate text-[11px] text-muted">
        <Link to="/app/focus" className="font-bold hover:text-accent">
          {topic || 'Belajar umum'} · Buka timer
        </Link>
      </div>
    </aside>,
    document.body,
  )
}
