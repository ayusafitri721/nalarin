import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowRight, Clock, Compass, Funnel, MagnifyingGlass, SlidersHorizontal } from '@phosphor-icons/react'
import { EmptyState, ProgressBar, SectionHeader } from '@/components/ui'
import { universes } from '@/data/content'
import { useTopics } from '@/store/useContentStore'
import { cn, hueFromHex } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { useActiveTrack } from '@/lib/activeTrack'

type TrackFilter = 'Semua' | (typeof universes)[number]['track']

const categoryArt: Record<string, string> = {
  TK: 'topic-creative',
  SD: 'topic-science',
  SMP: 'topic-science',
  SMA: 'topic-mind',
  SNBT: 'topic-history',
  SKD: 'topic-history',
  TKA: 'topic-digital',
  Teknologi: 'topic-digital',
}

function topicArt(title: string): string {
  if (/warna|bentuk|kreativ|literasi|bahasa|membaca|seni|penulisan/i.test(title)) return 'topic-creative'
  if (/fisika|biologi|alam|ipa|sains|science|hewan|tumbuhan|lingkungan/i.test(title)) return 'topic-science'
  if (/matematika|angka|berhitung|operasi|pecahan|kuantitatif|logika|penalaran/i.test(title)) return 'topic-digital'
  if (/sejarah|ips|wawasan|geografi|ekonomi|kebangsaan/i.test(title)) return 'topic-history'
  return 'topic-mind'
}

export default function Explore() {
  const topics = useTopics()
  const [query, setQuery] = useState('')
  const [difficulty, setDifficulty] = useState('Semua')
  const [status, setStatus] = useState('Semua')
  const [activeTrack, setActiveTrack] = useActiveTrack()
  const [params] = useSearchParams()
  const [track, setTrackState] = useState<TrackFilter>(activeTrack === 'semua' ? 'Semua' : activeTrack)

  useEffect(() => {
    setTrackState(activeTrack === 'semua' ? 'Semua' : activeTrack)
  }, [activeTrack])

  useEffect(() => {
    const value = params.get('track')
    if (value && universes.some((universe) => universe.track === value)) setTrackState(value as TrackFilter)
  }, [params])

  const setTrack = (value: TrackFilter) => {
    setTrackState(value)
    setActiveTrack(value === 'Semua' ? 'semua' : value)
  }
  const [grade, setGrade] = useState('Semua')
  const [showFilters, setShowFilters] = useState(false)
  const completed = useAppStore((s) => s.completedLessons)
  const quizResults = useAppStore((s) => s.quizResults)
  const accent = useAppStore((s) => s.theme.accent)

  let backgroundHue = hueFromHex(accent) - 250
  if (backgroundHue > 180) backgroundHue -= 360
  if (backgroundHue < -180) backgroundHue += 360

  const progressOf = (topic: (typeof topics)[number]) => {
    const done = topic.lessons.filter((lesson) => completed.includes(lesson.id)).length
    const lessonValue = topic.lessons.length ? Math.round((done / topic.lessons.length) * 100) : 0
    const quiz = quizResults.find((result) => result.quizId === topic.quizId)
    const quizValue = quiz ? Math.round((quiz.score / quiz.total) * 100) : 0
    return Math.round((lessonValue + quizValue) / 2)
  }
  const statusOf = (topic: (typeof topics)[number]) => {
    const progress = progressOf(topic)
    return progress === 100 ? 'selesai' : progress > 0 ? 'berjalan' : 'belum'
  }

  const filtered = topics.filter((t) => {
    const matchQuery = t.title.toLowerCase().includes(query.toLowerCase()) || t.description.toLowerCase().includes(query.toLowerCase())
    const matchDifficulty = difficulty === 'Semua' || t.difficulty === difficulty
    const matchStatus = status === 'Semua' || statusOf(t) === status
    const matchTrack = track === 'Semua' || t.track === track
    const matchGrade = grade === 'Semua' || t.grade === Number(grade)
    return matchQuery && matchDifficulty && matchStatus && matchTrack && matchGrade
  })

  const gradeOptions = track === 'sd'
    ? [1, 2, 3, 4, 5, 6]
    : track === 'smp'
      ? [7, 8, 9]
      : track === 'sma'
        ? [10, 11, 12]
        : []

  return (
    <div className="space-y-7">
      <div className="relative min-h-[200px] overflow-hidden rounded-[24px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: "url('/assets/evenlyns/bg-explore-pulau.svg')",
            backgroundSize: '100% 100%',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            filter: `hue-rotate(${backgroundHue}deg)`,
          }}
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/20 via-black/5 to-transparent" aria-hidden="true" />
        <div className="relative max-w-xl p-6 md:p-9">
          <span className="pill !bg-white/20 !text-white"><Compass size={13} /> Knowledge Universe</span>
          <h1 className="mt-4 font-display text-2xl font-extrabold text-white sm:text-3xl">Explore the Knowledge Universe</h1>
          <p className="mt-2 text-sm text-white/80">Temukan dunia pengetahuan sesuai minatmu. Mulai dari rasa ingin tahu.</p>
          <Link to="#kategori" className="btn mt-5 border-0 bg-white !text-accent hover:bg-white/90">Jelajahi Sekarang <ArrowRight size={15} /></Link>
        </div>
      </div>

      <div>
        <form onSubmit={(e) => e.preventDefault()} className="relative">
          <MagnifyingGlass size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari topik, universe, game, atau pertanyaan..." aria-label="Cari materi" className="input !py-3 !pl-12 !pr-28" />
          <button type="button" onClick={() => setShowFilters(!showFilters)} className={cn('absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold', showFilters ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>
            <SlidersHorizontal size={14} /> Filter
          </button>
        </form>

        {showFilters && (
          <div className="card mt-3 flex flex-wrap gap-4">
            <div>
              <p className="mb-2 text-xs font-bold text-muted">Jalur belajar</p>
              <div className="flex flex-wrap gap-1.5">
                <button onClick={() => { setTrack('Semua'); setGrade('Semua') }} className={cn('rounded-full px-3 py-1.5 text-xs font-bold', track === 'Semua' ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>Semua</button>
                {universes.map((u) => (
                  <button key={u.track} onClick={() => { setTrack(u.track); setGrade('Semua') }} className={cn('rounded-full px-3 py-1.5 text-xs font-bold', track === u.track ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>{u.title}</button>
                ))}
              </div>
            </div>
            {gradeOptions.length > 0 && (
              <div>
                <p className="mb-2 text-xs font-bold text-muted">Kelas</p>
                <div className="flex flex-wrap gap-1.5">
                  {gradeOptions.map((g) => (
                    <button key={g} onClick={() => setGrade(String(g))} className={cn('rounded-full px-3 py-1.5 text-xs font-bold', grade === String(g) ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>Kelas {g}</button>
                  ))}
                </div>
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-bold text-muted">Tingkat kesulitan</p>
              <div className="flex flex-wrap gap-1.5">
                {['Semua', 'Pemula', 'Menengah', 'Lanjut'].map((d) => (
                  <button key={d} onClick={() => setDifficulty(d)} className={cn('rounded-full px-3 py-1.5 text-xs font-bold', difficulty === d ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>{d}</button>
                ))}
              </div>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold text-muted">Status</p>
              <div className="flex flex-wrap gap-1.5">
                {['Semua', 'belum', 'berjalan', 'selesai'].map((s) => (
                  <button key={s} onClick={() => setStatus(s)} className={cn('rounded-full px-3 py-1.5 text-xs font-bold capitalize', status === s ? 'bg-accent text-white' : 'bg-accent-soft text-accent')}>{s}</button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <section id="kategori">
        <SectionHeader title="Kategori Populer" subtitle="Pilih dunia yang ingin kamu jelajahi." />
        <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-8">
          {universes.map((u) => (
            <Link key={u.id} to={`/app/explore?track=${u.track}`} className="card group flex flex-col items-center gap-2 !p-3 text-center transition-transform hover:-translate-y-1 hover:shadow-hover">
              <span className="grid h-14 w-14 place-items-center rounded-2xl" style={{ background: u.soft }}>
                <img src={`/assets/evenlyns/landing/${categoryArt[u.title]}.svg`} alt="" aria-hidden="true" className="h-12 w-12 object-contain transition-transform duration-300 group-hover:scale-110" />
              </span>
              <span className="text-[11px] font-bold leading-tight">{u.title}</span>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeader title="Direkomendasikan untukmu" subtitle={`${filtered.length} topik ditemukan`} />
        {filtered.length === 0 ? (
          <EmptyState icon={<Funnel size={24} />} title="Tidak ada hasil" description="Coba ubah kata kunci atau filter pencarianmu." action={<button className="btn btn-primary" onClick={() => { setQuery(''); setDifficulty('Semua'); setStatus('Semua'); setTrack('Semua'); setGrade('Semua') }}>Reset filter</button>} />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((t) => (
              <Link key={t.id} to={`/app/topic/${t.slug}`} className="card group overflow-hidden !p-0 transition-all hover:-translate-y-1 hover:shadow-hover">
                <div className="relative h-28 overflow-hidden" style={{ background: t.soft }}>
                  <img src={`/assets/evenlyns/landing/${topicArt(t.title)}.svg`} alt="" aria-hidden="true" className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-110" />
                  <span className="absolute left-3 top-3 rounded-full bg-surface/85 px-2.5 py-1 text-[10px] font-bold text-ink">{t.grade ? `Kelas ${t.grade}` : universes.find((u) => u.track === t.track)?.title ?? t.difficulty}</span>
                </div>
                <div className="p-4">
                  <h3 className="font-display text-sm font-extrabold leading-snug">{t.title}</h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted">{t.description}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted">
                    <span className="inline-flex items-center gap-1"><Clock size={12} /> {t.duration} menit</span>
                    <span className="font-bold capitalize" style={{ color: t.accent }}>{statusOf(t)}</span>
                  </div>
                  {progressOf(t) > 0 && <ProgressBar value={progressOf(t)} className="mt-3 !h-1.5" tone={t.accent} />}
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
