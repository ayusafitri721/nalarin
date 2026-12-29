import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import { BookOpen, Coffee, ArrowsOut, ArrowsIn, Pause, Play, ArrowCounterClockwise, Leaf, Timer, Trophy, X } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { FocusBackdrop, focusBackgrounds, focusBackgroundUrl, type FocusBackgroundId } from '@/components/FocusBackdrop'
import { Select } from '@/components/Select'
import { useActiveTrack } from '@/lib/activeTrack'
import { cn } from '@/lib/utils'
import { prepareFocusAlarm } from '@/lib/focusAlarm'
import { useAppStore } from '@/store/useAppStore'
import { useTopics } from '@/store/useContentStore'
import { useFocusStore, type FocusMode } from '@/store/useFocusStore'

const presets: Array<{ mode: FocusMode; label: string; minutes: number; icon: typeof Timer; hint: string }> = [
  { mode: 'focus', label: 'Fokus', minutes: 25, icon: Timer, hint: 'Sesi belajar utama' },
  { mode: 'short', label: 'Istirahat pendek', minutes: 5, icon: Coffee, hint: 'Napar setelah fokus' },
  { mode: 'long', label: 'Istirahat panjang', minutes: 15, icon: Leaf, hint: 'Pemulihan lebih lama' },
]

const formatTime = (seconds: number) => {
  const minutes = Math.floor(seconds / 60)
  const rest = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`
}

export default function Focus() {
  const [activeTrack] = useActiveTrack()
  const topics = useTopics()
  const showToast = useAppStore((s) => s.showToast)
  const { owner, background, topic, setBackground, setTopic, setDuration, mode, durationSec, remainingSec, endsAt, running, sessions, totalMinutes, history, start, pause, resume, reset } = useFocusStore()
  const [now, setNow] = useState(Date.now())
  const [custom, setCustom] = useState('25')
  const [searchParams] = useSearchParams()
  const [fullscreen, setFullscreen] = useState(() => searchParams.get('full') === '1')
  const appliedGoal = useRef<string | null>(null)
  const dailyGoal = useAppStore((s) => s.onboarding?.dailyGoal ?? 10)
  const themeMode = useAppStore((s) => s.theme.mode)

  const scopedTopics = useMemo(
    () => activeTrack === 'semua' ? topics : topics.filter((item) => item.track === activeTrack),
    [topics, activeTrack],
  )

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 500)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!fullscreen) return
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape') setFullscreen(false) }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [fullscreen])

  const remaining = running && endsAt ? Math.max(0, Math.ceil((endsAt - now) / 1000)) : remainingSec
  const progress = durationSec > 0 ? Math.min(100, Math.max(0, ((durationSec - remaining) / durationSec) * 100)) : 0
  const current = presets.find((preset) => preset.mode === mode) ?? presets[0]
  const circumference = 2 * Math.PI * 88

  useEffect(() => {
    if (topic !== 'Belajar umum' && !scopedTopics.some((item) => item.title === topic)) setTopic('Belajar umum')
  }, [scopedTopics, topic])

  useEffect(() => {
    const fromUrl = searchParams.get('minutes')
    const key = `${owner}-${fromUrl ?? ''}-${dailyGoal}`
    if (appliedGoal.current === key || running) return
    const minutes = fromUrl ? Number(fromUrl) : dailyGoal
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) return
    appliedGoal.current = key
    setDuration(minutes)
    setCustom(String(minutes))
  }, [owner, dailyGoal, searchParams, running, setDuration])

  const onCustomChange = (raw: string) => {
    setCustom(raw)
    const minutes = Number(raw)
    if (Number.isFinite(minutes) && minutes >= 1 && minutes <= 180) setDuration(minutes)
  }

  const applyCustom = () => {
    const minutes = Number(custom)
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 180) {
      showToast('Durasi harus antara 1 sampai 180 menit.', 'error')
      return
    }
    void startTimer('focus', minutes)
  }

  const startTimer = async (targetMode: FocusMode, minutes: number) => {
    try {
      await prepareFocusAlarm()
    } catch {
      showToast('Timer dimulai, tetapi suara dering tidak dapat diaktifkan.', 'info')
    }
    start(targetMode, minutes)
  }

  const resumeTimer = async () => {
    try {
      await prepareFocusAlarm()
    } catch {
      showToast('Timer dilanjutkan, tetapi suara dering tidak dapat diaktifkan.', 'info')
    }
    resume()
  }

  return (
    <div className="space-y-6">
      <div>
        <span className="pill"><Timer size={13} /> Focus Timer</span>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Waktu Fokusmu</h1>
        <p className="mt-1.5 text-sm text-muted">Satu sesi, satu tujuan. Timer tetap berjalan meski kamu pindah halaman.</p>
      </div>

      <section className="card">
        <h2 className="section-title">Suasana fokus</h2>
        <p className="mt-1 text-xs text-muted">Pilih latar belajar; warnanya mengikuti tema yang sedang kamu pakai.</p>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {focusBackgrounds.map((item) => {
            const active = background === item.id
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setBackground(item.id as FocusBackgroundId)}
                aria-pressed={active}
                className={cn('relative h-20 overflow-hidden rounded-xl border transition-all', active ? 'border-accent ring-2 ring-accent/40' : 'border-line hover:border-accent/50')}
              >
                <span className="absolute inset-0" style={{ backgroundImage: `url('${focusBackgroundUrl(item.id)}')`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
                <span className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                <span className="absolute inset-x-1 bottom-1 flex items-center justify-center gap-1 text-[11px] font-extrabold text-white">
                  {active && <Check size={12} />} {item.label}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      <FocusBackdrop background={background} className="p-3 md:p-4">
      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <section className="card">
          <h2 className="section-title">Pilih sesi</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {presets.map((preset) => {
              const Icon = preset.icon
              const active = mode === preset.mode && durationSec === preset.minutes * 60
              return (
                <button
                  key={preset.mode}
                  onClick={() => void startTimer(preset.mode, preset.minutes)}
                  className={cn(
                    'rounded-2xl border p-3 text-left transition-all',
                    active ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:border-accent/50 hover:text-accent',
                  )}
                >
                  <Icon size={18} />
                  <p className="mt-2 text-xs font-extrabold">{preset.label}</p>
                  <p className="mt-0.5 text-[10px] text-muted">{preset.minutes} menit · {preset.hint}</p>
                </button>
              )
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-end gap-2">
            <div className="min-w-[140px] flex-1">
              <label className="label">Durasi kustom (menit)</label>
              <input className="input" type="number" min={1} max={180} value={custom} onChange={(event) => onCustomChange(event.target.value)} aria-label="Durasi kustom" />
            </div>
            <button onClick={applyCustom} className="btn btn-outline !text-xs">Atur & mulai</button>
          </div>
          <p className="mt-2 text-[11px] text-muted">Durasi awal mengikuti target belajar harianmu ({dailyGoal} menit) dari onboarding.</p>

          <div className="mt-5 flex flex-wrap items-end gap-3">
            <div className="min-w-[180px] flex-1">
              <label className="label">Fokus untuk</label>
              <Select
                label="Topik yang difokuskan"
                value={topic}
                onChange={setTopic}
                options={[
                  { value: 'Belajar umum', label: 'Belajar umum' },
                  ...scopedTopics.map((item) => ({ value: item.title, label: item.title })),
                ]}
              />
            </div>
          </div>

          <div className="relative mx-auto mt-6 h-56 w-56">
            <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden="true">
              <circle cx="100" cy="100" r="88" stroke="var(--line)" strokeWidth="12" fill="none" />
              <circle
                cx="100"
                cy="100"
                r="88"
                stroke="var(--accent)"
                strokeWidth="12"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress / 100)}
                className="transition-[stroke-dashoffset] duration-500"
              />
            </svg>
            <div className="absolute inset-0 grid place-items-center text-center">
              <div>
                <p className="font-display text-4xl font-extrabold tabular-nums">{formatTime(remaining)}</p>
                <p className="mt-1 text-xs font-bold text-muted">{current.label}</p>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {running ? (
              <button onClick={pause} className="btn btn-primary !px-6"><Pause size={16} /> Jeda</button>
            ) : remaining > 0 && remaining < durationSec ? (
              <button onClick={() => void resumeTimer()} className="btn btn-primary !px-6"><Play size={16} /> Lanjut</button>
            ) : (
              <button onClick={() => void startTimer(mode, Math.max(1, Math.round(durationSec / 60)))} className="btn btn-primary !px-6"><Play size={16} /> Mulai</button>
            )}
            <button onClick={reset} className="btn btn-outline !text-xs"><ArrowCounterClockwise size={14} /> Ulangi</button>
            <button onClick={() => window.open('/app/focus?full=1', '_blank', 'noopener,noreferrer')} className="btn btn-soft !text-xs"><ArrowsOut size={14} /> Fokus penuh</button>
          </div>
          <p className="mt-4 text-center text-[11px] text-muted">Selesaikan sesi fokus untuk mendapat +20 XP. Reward hanya diberikan sekali per sesi.</p>
        </section>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="card">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-accent-soft text-accent"><Check size={17} /></span>
              <p className="mt-3 font-display text-xl font-extrabold">{sessions}</p>
              <p className="text-[11px] font-bold text-muted">Sesi selesai</p>
            </div>
            <div className="card">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-success/15 text-success"><Trophy size={17} /></span>
              <p className="mt-3 font-display text-xl font-extrabold">{totalMinutes}</p>
              <p className="text-[11px] font-bold text-muted">Menit fokus</p>
            </div>
          </div>

          <section className="card">
            <h2 className="section-title">Sesi terakhir</h2>
            <div className="mt-3 space-y-2">
              {history.length === 0 ? (
                <p className="text-xs text-muted">Belum ada sesi fokus yang selesai.</p>
              ) : history.map((item) => (
                <div key={item.id} className="rounded-xl bg-bg px-3 py-2">
                  <p className="truncate text-xs font-bold">{item.topic}</p>
                  <p className="mt-0.5 text-[10px] text-muted">{item.minutes} menit · {new Date(item.completedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}</p>
                </div>
              ))}
            </div>
          </section>

          <Link to="/app/quest" className="inline-flex items-center gap-1.5 text-xs font-bold text-accent hover:underline"><BookOpen size={14} /> Lihat quest harian</Link>
        </div>
      </div>
      </FocusBackdrop>

      {fullscreen && createPortal(
        <div className="fixed inset-0 z-[100] bg-bg">
          <FocusBackdrop background={background} bare className="h-full w-full">
            <div className="relative flex min-h-screen flex-col items-center justify-center gap-6 px-4">
              <div className="absolute left-4 top-4 flex flex-wrap items-center gap-2">
                <span className="pill !bg-surface/80 !text-ink"><current.icon size={12} /> {current.label}</span>
                <span className="pill !bg-surface/80 !text-ink">
                  <span className="h-2 w-2 rounded-full" style={{ background: 'var(--accent)' }} />
                  {focusBackgrounds.find((item) => item.id === background)?.label} · {themeMode === 'light' ? 'Terang' : themeMode === 'dark' ? 'Gelap' : 'Sistem'}
                </span>
              </div>
              <button
                onClick={() => setFullscreen(false)}
                className="absolute right-4 top-4 grid h-10 w-10 place-items-center rounded-xl bg-surface/80 text-ink transition-colors hover:bg-surface"
                aria-label="Tutup fokus penuh"
              >
                <X size={20} />
              </button>

              <p className="text-center text-sm font-bold text-ink">{topic}</p>
              <div className="relative h-72 w-72 sm:h-96 sm:w-96">
                <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90" aria-hidden="true">
                  <circle cx="100" cy="100" r="88" stroke="var(--line)" strokeWidth="10" fill="none" />
                  <circle
                    cx="100"
                    cy="100"
                    r="88"
                    stroke="var(--accent)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={circumference * (1 - progress / 100)}
                    className="transition-[stroke-dashoffset] duration-500"
                  />
                </svg>
                <div className="absolute inset-0 grid place-items-center">
                  <p className="font-display text-6xl font-extrabold tabular-nums text-ink sm:text-7xl">{formatTime(remaining)}</p>
                </div>
              </div>

              <div className="flex flex-wrap justify-center gap-3">
                {running ? (
                  <button onClick={pause} className="btn btn-primary !px-8 !py-3"><Pause size={18} /> Jeda</button>
                ) : remaining > 0 && remaining < durationSec ? (
                  <button onClick={() => void resumeTimer()} className="btn btn-primary !px-8 !py-3"><Play size={18} /> Lanjut</button>
                ) : (
                  <button onClick={() => void startTimer(mode, Math.max(1, Math.round(durationSec / 60)))} className="btn btn-primary !px-8 !py-3"><Play size={18} /> Mulai</button>
                )}
                <button onClick={reset} className="btn btn-outline !px-6"><ArrowCounterClockwise size={16} /> Ulangi</button>
              </div>

              <button onClick={() => setFullscreen(false)} className="btn btn-outline !text-xs"><ArrowsIn size={14} /> Keluar fokus penuh</button>
            </div>
          </FocusBackdrop>
        </div>,
        document.body,
      )}
    </div>
  )
}
