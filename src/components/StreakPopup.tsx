import { useEffect, useRef, useState } from 'react'
import { Flame } from 'lucide-react'
import { useAppStore } from '@/store/useAppStore'

const sparks = [
  { left: '18%', delay: '0ms' },
  { left: '36%', delay: '220ms' },
  { left: '58%', delay: '420ms' },
  { left: '76%', delay: '140ms' },
]

export function StreakPopup() {
  const streak = useAppStore((s) => s.user?.streak ?? 0)
  const previous = useRef(streak)
  const [visibleStreak, setVisibleStreak] = useState<number | null>(null)

  useEffect(() => {
    const before = previous.current
    previous.current = streak
    if (streak !== before + 1) return
    setVisibleStreak(streak)
    const timer = window.setTimeout(() => setVisibleStreak(null), 3400)
    return () => window.clearTimeout(timer)
  }, [streak])

  if (visibleStreak === null) return null

  return (
    <div className="pointer-events-none fixed inset-x-0 top-20 z-[60] flex justify-center px-4">
      <div className="streak-popup relative flex items-center gap-3 overflow-hidden rounded-2xl border border-warning/30 bg-surface px-5 py-3 shadow-modal">
        <div className="relative grid h-12 w-12 shrink-0 place-items-center">
          <Flame className="streak-flame" size={38} strokeWidth={2.4} />
          {sparks.map((spark) => (
            <Flame
              key={spark.left}
              className="streak-spark absolute bottom-1 text-warning"
              size={12}
              style={{ left: spark.left, animationDelay: spark.delay }}
            />
          ))}
        </div>
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-wide text-warning">Streak</p>
          <p className="font-display text-base font-extrabold">{visibleStreak} hari berturut-turut</p>
        </div>
      </div>
    </div>
  )
}
