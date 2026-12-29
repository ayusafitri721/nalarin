import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, ArrowRight, BookOpen, Brain, Flame, Pencil, Books, Target } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { Logo } from '@/components/Illustrations'
import { accentPresets, companionAssets, companions, interestTrack } from '@/data/content'
import { findUpnCampus } from '@/data/upnPrograms'
import { defaultTheme, useAppStore } from '@/store/useAppStore'
import { cn, hueFromHex } from '@/lib/utils'
import { writeActiveTrack } from '@/lib/activeTrack'
import { getRegistrationCampusByEmail, getRegistrationCampusFromStorage } from '@/lib/registrationApi'
import type { ThemeState } from '@/types'

const campuses = [
  { id: 'upnvj', label: 'UPNVJ', name: 'UPN "Veteran" Jakarta', color: '#4E85FD', image: 'topic-creative' },
  { id: 'upnvy', label: 'UPNVY', name: 'UPN "Veteran" Yogyakarta', color: '#5E94F0', image: 'topic-science' },
  { id: 'upnvt', label: 'UPNVT', name: 'UPN "Veteran" Jawa Timur', color: '#3D72CE', image: 'topic-mind' },
]

const goals = [
  { id: 'knowledge', label: 'Memperluas pengetahuan umum', icon: BookOpen },
  { id: 'thinking', label: 'Mengembangkan kemampuan berpikir', icon: Brain },
  { id: 'skill', label: 'Mempelajari keterampilan baru', icon: Books },
  { id: 'career', label: 'Mendukung kebutuhan akademik atau pekerjaan', icon: Target },
  { id: 'explore', label: 'Mengeksplorasi hal baru', icon: Flame },
]

const dailyGoals = [5, 10, 20, 30]

/** Resolusi nama kampus (full name dari pendaftaran) ke kode kampus onboarding. */
function resolveCampusCode(targetUniversity: string): string | null {
  const exact = findUpnCampus(targetUniversity)
  if (exact) return exact.code.toLowerCase()
  const upper = targetUniversity.toUpperCase()
  for (const code of ['UPNVJ', 'UPNVY', 'UPNVT'] as const) {
    if (upper.includes(code)) return code.toLowerCase()
  }
  return null
}

export default function Onboarding() {
  const navigate = useNavigate()
  const location = useLocation()
  const finishOnboarding = useAppStore((s) => s.finishOnboarding)
  const saved = useAppStore((s) => s.onboarding)
  const storeName = useAppStore((s) => s.user?.name ?? '')
  const setAccent = useAppStore((s) => s.setAccent)
  const setThemeMode = useAppStore((s) => s.setThemeMode)
  const applyTheme = useAppStore((s) => s.applyTheme)
  const showToast = useAppStore((s) => s.showToast)

  const [step, setStep] = useState(1)
  const registeredName = (location.state as { name?: string } | null)?.name ?? ''
  const initialName = saved?.name ?? (registeredName || storeName)
  const [name, setName] = useState(initialName)
  const [editingName, setEditingName] = useState(false)
  const [selectedCampus, setSelectedCampus] = useState<string>(saved?.upnCampus ?? '')
  const [lockedCampus, setLockedCampus] = useState(false)
  const [selectedGoals, setSelectedGoals] = useState<string[]>(saved?.goals ?? [])
  const [dailyGoal, setDailyGoal] = useState(saved?.dailyGoal ?? 10)
  const [companion, setCompanion] = useState(saved?.companion ?? 'nori')
  const [accent, setAccentLocal] = useState<ThemeState>(saved?.theme ?? defaultTheme)

  useEffect(() => {
    if (saved?.theme) return
    useAppStore.setState({ theme: defaultTheme })
    applyTheme()
  }, [saved?.theme, applyTheme])

  // Kampus otomatis diambil dari pendaftaran user yang login (RPC → fallback localStorage).
  // Jadi onboarding tidak menawarkan kampus yang berbeda dengan yang sudah didaftarkan.
  useEffect(() => {
    if (saved?.upnCampus) return
    let cancelled = false
    const email = useAppStore.getState().user?.email
    if (!email) return

    void (async () => {
      const fromRpc = await getRegistrationCampusByEmail(email)
      if (cancelled) return
      if (fromRpc) {
        const code = resolveCampusCode(fromRpc)
        if (code) {
          setSelectedCampus(code)
          setLockedCampus(true)
        }
        return
      }
      const fromStorage = getRegistrationCampusFromStorage(email)
      if (fromStorage) {
        const code = resolveCampusCode(fromStorage)
        if (code) {
          setSelectedCampus(code)
          setLockedCampus(true)
        }
      }
    })()

    return () => { cancelled = true }
  }, [])

  const toggleGoal = (id: string) => {
    if (selectedGoals.includes(id)) {
      setSelectedGoals(selectedGoals.filter((item) => item !== id))
      return
    }
    if (selectedGoals.length >= 3) {
      showToast('Maksimal 3 tujuan belajar yang bisa dipilih.', 'info')
      return
    }
    setSelectedGoals([...selectedGoals, id])
  }

  const applyTrackFromCampus = () => {
    const track = interestTrack[selectedCampus] ?? 'semua'
    writeActiveTrack(track)
  }

  const next = () => {
    if (step < 7) { setStep(step + 1); return }
    applyTrackFromCampus()
    finishOnboarding({ name, upnCampus: selectedCampus, goals: selectedGoals, dailyGoal, companion, theme: accent })
    navigate('/app')
  }

  const back = () => (step > 1 ? setStep(step - 1) : navigate(-1))

  const skip = () => {
    applyTrackFromCampus()
    finishOnboarding({
      name: name.trim() || useAppStore.getState().user?.name || 'Learner',
      upnCampus: selectedCampus,
      goals: selectedGoals,
      dailyGoal,
      companion,
      theme: accent,
    })
    navigate('/app')
  }

  const canContinue =
    step === 1 ? name.trim().length >= 2 :
    step === 2 ? selectedCampus.length > 0 :
    step === 3 ? selectedGoals.length > 0 :
    true

  let backgroundHue = hueFromHex(accent.accent) - 250
  if (backgroundHue > 180) backgroundHue -= 360
  if (backgroundHue < -180) backgroundHue += 360

  const applyPreview = (nextTheme: ThemeState) => {
    setAccentLocal(nextTheme)
    setAccent(nextTheme.accent)
    setThemeMode(nextTheme.mode)
  }

  return (
    <div className="min-h-screen bg-bg">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center"
        style={{
          backgroundImage: "url('/assets/evenlyns/onboarding-bg.svg')",
          backgroundAttachment: 'fixed',
          filter: `hue-rotate(${backgroundHue}deg)`,
        }}
      />
      <div className="relative z-10">
        <header className="mx-auto flex h-16 max-w-[1100px] items-center justify-between px-4">
        <Logo />
        <button onClick={skip} className="text-sm font-bold text-muted hover:text-accent">Lewati</button>
      </header>

      <main className="mx-auto max-w-[1100px] px-4 pb-16 pt-4">
        <div className="mx-auto mb-6 flex max-w-xl items-center gap-1.5" aria-label={`Langkah ${step} dari 7`}>
          {Array.from({ length: 7 }).map((_, i) => (
            <span key={i} className={cn('h-1.5 flex-1 rounded-full transition-colors', i < step ? 'bg-accent' : 'bg-line')} />
          ))}
        </div>
        <p className="mb-4 text-center text-xs font-bold text-muted">Step {step} / 7</p>

        <div className="mx-auto max-w-2xl">
          <div className="card relative overflow-hidden !p-7 sm:!p-9">
            <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-accent-soft blur-2xl" />

            {step === 1 && (
              <div className="relative text-center">
                <img
                  src={companionAssets.nori}
                  alt="Mochi, teman belajar Evenlyns"
                  className="mx-auto h-[150px] w-[150px] object-contain drop-shadow-[0_12px_18px_rgba(15,35,82,.18)]"
                />
                <h1 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">Selamat datang, {name || 'Learner'} di Evenlyns!</h1>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">Nama dari pendaftaranmu sudah kami pakai. Kalau mau, kamu bisa menggantinya di sini.</p>
                {editingName ? (
                  <div className="mx-auto mt-6 flex max-w-xs flex-col items-center gap-3">
                    <input
                      autoFocus
                      className="input w-full text-center font-display font-bold"
                      placeholder="Nama kamu"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    {name.length > 0 && name.trim().length < 2 && <p className="-mt-1 text-xs font-semibold text-danger">Nama minimal 2 karakter</p>}
                    <button type="button" onClick={() => { setName(initialName); setEditingName(false) }} className="text-xs font-bold text-muted hover:text-accent">Batal</button>
                  </div>
                ) : (
                  <button type="button" onClick={() => setEditingName(true)} className="btn btn-soft mt-5 !text-xs">
                    <Pencil size={14} /> Ganti nama
                  </button>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="relative">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Mau fokus belajar ke mana?</h1>
                <p className="mt-2 text-sm text-muted">
                  {lockedCampus
                    ? 'Kampus ini sudah dipilih saat pendaftaranmu dan otomatis terpilih.'
                    : 'Pilih satu kampus UPN yang ingin kamu tekuni dulu.'}
                </p>
                {lockedCampus && (
                  <p className="mt-2 rounded-xl bg-accent-soft px-3 py-2 text-xs font-semibold text-accent">
                    Sesuai pendaftaranmu · tidak bisa diubah di onboarding
                  </p>
                )}
                <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {campuses.map((c) => {
                    const active = selectedCampus === c.id
                    return (
                      <button key={c.id} onClick={() => { if (!lockedCampus) setSelectedCampus(c.id) }} disabled={lockedCampus} className={cn('relative flex flex-col items-center gap-2 rounded-2xl border p-4 text-center transition-all', active ? 'border-accent bg-accent-soft shadow-card' : 'border-line bg-surface hover:border-accent/50', lockedCampus && !active ? 'opacity-60' : '', lockedCampus && 'cursor-default')} aria-pressed={active}>
                        {active && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-accent text-white"><Check size={12} /></span>}
                        <span className="grid h-12 w-14 place-items-center rounded-xl" style={{ background: `${c.color}22` }}>
                          <img src={`/assets/evenlyns/landing/${c.image}.svg`} alt="" aria-hidden="true" className="h-11 w-12 object-contain" />
                        </span>
                        <span className="font-display text-xs font-bold leading-tight">{c.label}</span>
                        <span className="text-[10px] font-semibold text-muted">{c.name}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="relative">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Apa tujuan belajarmu?</h1>
                <p className="mt-2 text-sm text-muted">Pilih satu sampai tiga tujuan agar rekomendasi lebih sesuai.</p>
                <p className="mt-1 text-[11px] font-bold text-accent">Maksimal 3 tujuan · {selectedGoals.length}/3 dipilih</p>
                <div className="mt-6 space-y-2.5">
                  {goals.map((g) => {
                    const Icon = g.icon
                    const active = selectedGoals.includes(g.id)
                    return (
                      <button key={g.id} onClick={() => toggleGoal(g.id)} className={cn('flex w-full items-center gap-3 rounded-2xl border p-3.5 text-left transition-all', active ? 'border-accent bg-accent-soft' : 'border-line hover:border-accent/50')} aria-pressed={active}>
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface text-accent shadow-card"><Icon size={18} /></span>
                        <span className="flex-1 text-sm font-semibold">{g.label}</span>
                        <span className={cn('grid h-5 w-5 place-items-center rounded-full border-2', active ? 'border-accent bg-accent text-white' : 'border-line')}>{active && <Check size={12} />}</span>
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="relative">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Target belajar harianmu?</h1>
                <p className="mt-2 text-sm text-muted">Panduan fleksibel, bukan aturan yang menghukum. Bisa diubah kapan saja.</p>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {dailyGoals.map((m) => (
                    <button key={m} onClick={() => setDailyGoal(m)} className={cn('rounded-2xl border p-5 text-center transition-all', dailyGoal === m ? 'border-accent bg-accent-soft shadow-card' : 'border-line hover:border-accent/50')} aria-pressed={dailyGoal === m}>
                      <p className="font-display text-2xl font-extrabold text-accent">{m}</p>
                      <p className="text-xs font-semibold text-muted">menit / hari</p>
                    </button>
                  ))}
                </div>
                <div className="mt-6 flex items-center gap-3 rounded-2xl bg-accent-soft p-4">
                  <img src={companionAssets.nori} alt="" aria-hidden="true" className="h-16 w-16 shrink-0 object-contain" />
                  <p className="text-xs leading-relaxed text-muted">Satu langkah kecil tetap berarti. Target ini hanya membantu kamu menjaga ritme.</p>
                </div>
              </div>
            )}

            {step === 5 && (
              <div className="relative">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Pilih Companion-mu!</h1>
                <p className="mt-2 text-sm text-muted">Teman belajar yang akan menemani perjalananmu.</p>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {companions.map((c) => (
                    <button key={c.id} onClick={() => setCompanion(c.id)} className={cn('rounded-2xl border p-3 text-center transition-all', companion === c.id ? 'border-accent bg-accent-soft shadow-card' : 'border-line hover:border-accent/50')} aria-pressed={companion === c.id}>
                      <div className="mx-auto grid h-20 w-20 place-items-center rounded-2xl" style={{ background: `${c.color}1A` }}>
                        <img src={companionAssets[c.id]} alt="" aria-hidden="true" className="h-[76px] w-[76px] object-contain" />
                      </div>
                      <p className="mt-2 font-display text-sm font-extrabold">{c.name}</p>
                      <p className="mt-1 text-[11px] leading-snug text-muted">{c.description}</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {step === 6 && (
              <div className="relative">
                <h1 className="font-display text-2xl font-extrabold sm:text-3xl">Pilih tema belajarmu</h1>
                <p className="mt-2 text-sm text-muted">Tema ini dipakai ke seluruh Evenlyns, termasuk latar halaman ini.</p>
                <div className="mt-6 flex flex-wrap gap-3">
                  {accentPresets.map((p) => (
                    <button key={p.name} onClick={() => applyPreview({ ...accent, accent: p.value })} className={cn('grid h-9 w-9 place-items-center rounded-full border-2 transition-transform hover:scale-110', accent.accent === p.value ? 'border-ink' : 'border-transparent')} style={{ background: p.value }} aria-label={`Tema ${p.name}`} aria-pressed={accent.accent === p.value}>
                      {accent.accent === p.value && <Check size={16} className="text-white" />}
                    </button>
                  ))}
                </div>
                <div className="mt-5 flex gap-2">
                  {(['light', 'dark', 'system'] as const).map((m) => (
                    <button key={m} onClick={() => applyPreview({ ...accent, mode: m })} className={cn('btn flex-1 text-xs', accent.mode === m ? 'btn-primary' : 'btn-outline')} aria-pressed={accent.mode === m}>
                      {m === 'light' ? 'Terang' : m === 'dark' ? 'Gelap' : 'Sistem'}
                    </button>
                  ))}
                </div>
                <div className="mt-6 rounded-2xl border border-line p-4">
                  <p className="mb-3 text-xs font-bold text-muted">Preview tampilan</p>
                  <div className="flex items-center gap-3">
                    <span className="btn btn-primary !py-2 !text-xs">Tombol Utama</span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-line"><span className="block h-full w-2/3 rounded-full" style={{ background: accent.accent }} /></span>
                    <img src={companionAssets[companion]} alt="" aria-hidden="true" className="h-11 w-11 object-contain" />
                  </div>
                </div>
              </div>
            )}

            {step === 7 && (
              <div className="relative text-center">
                <img src={companionAssets[companion]} alt="Companion pilihanmu" className="mx-auto h-[130px] w-[130px] object-contain drop-shadow-[0_12px_18px_rgba(15,35,82,.18)]" />
                <h1 className="mt-4 font-display text-2xl font-extrabold sm:text-3xl">Semua siap, {name || 'Learner'}!</h1>
                <p className="mt-2 text-sm text-muted">Ini ringkasan pilihanmu. Kamu bisa mengubahnya kapan saja.</p>
                <div className="mt-6 grid gap-2 text-left sm:grid-cols-2">
                  {[
                    ['Kampus', campuses.find((c) => c.id === selectedCampus)?.label ?? 'Belum dipilih'],
                    ['Tujuan', `${selectedGoals.length} tujuan dipilih`],
                    ['Target harian', `${dailyGoal} menit`],
                    ['Companion', companions.find((c) => c.id === companion)?.name ?? 'Mochi'],
                  ].map(([label, value]) => (
                    <div key={label} className="rounded-xl bg-accent-soft p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">{label}</p>
                      <p className="mt-1 text-sm font-bold">{value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex items-center justify-between gap-3">
            <button onClick={back} className="btn btn-outline"><ArrowLeft size={16} /> Kembali</button>
            <button onClick={next} disabled={!canContinue} className="btn btn-primary px-7">
              {step === 7 ? 'Selesai' : 'Lanjut'} <ArrowRight size={16} />
            </button>
          </div>
        </div>
      </main>
      </div>
    </div>
  )
}
