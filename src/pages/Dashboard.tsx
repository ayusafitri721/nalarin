import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, BookOpen, Flame, Target, Trophy, Lightning } from '@phosphor-icons/react'
import { EmptyState, ProgressBar, SectionHeader, StatCard } from '@/components/ui'
import { companionAssets, companions, quests } from '@/data/content'
import { useTopics } from '@/store/useContentStore'
import { useAppStore } from '@/store/useAppStore'
import { useFocusStore } from '@/store/useFocusStore'
import { hueFromHex } from '@/lib/utils'
import { useActiveTrack } from '@/lib/activeTrack'

const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']

const campusTopics: Record<string, string[]> = {
  UPNVJ: ['upnvj-tps-penalaran', 'upnvj-twk-kebangsaan', 'upnvj-tiu-intelegensia', 'upnvj-tkp-karakteristik'],
  UPNVY: ['upnvy-tps-penalaran', 'upnvy-twk-kebangsaan', 'upnvy-tiu-intelegensia', 'upnvy-tkp-karakteristik'],
  UPNVT: ['upnvt-tps-penalaran', 'upnvt-twk-kebangsaan', 'upnvt-tiu-intelegensia', 'upnvt-tkp-karakteristik'],
}

const campusNames: Record<string, string> = {
  UPNVJ: 'UPN "Veteran" Jakarta',
  UPNVY: 'UPN "Veteran" Yogyakarta',
  UPNVT: 'UPN "Veteran" Jawa Timur',
}

function localDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function lastSevenDays() {
  const today = new Date()
  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(today)
    date.setDate(today.getDate() - (6 - i))
    return { key: localDateKey(date), label: DAY_LABELS[date.getDay()] }
  })
}

export default function Dashboard() {
  const user = useAppStore((s) => s.user)
  const completed = useAppStore((s) => s.completedLessons)
  const quizResults = useAppStore((s) => s.quizResults)
  const onboarding = useAppStore((s) => s.onboarding)
  const accent = useAppStore((s) => s.theme.accent)
  const [activeTrack] = useActiveTrack()
  const topics = useTopics()

  const scopedTopics = activeTrack === 'semua' ? topics : topics.filter((topic) => topic.track === activeTrack)

  const recommendedTopics = useMemo(() => {
    const campus = onboarding?.upnCampus?.toLowerCase()
    const fallback = scopedTopics.slice(0, 3)
    if (!campus) return fallback
    const slugs = campusTopics[campus] ?? []
    const picked = slugs
      .map((slug) => scopedTopics.find((topic) => topic.slug === slug))
      .filter((topic): topic is (typeof topics)[number] => Boolean(topic))
    const unique = Array.from(new Set(picked))
    return unique.length ? unique.slice(0, 3) : fallback
  }, [onboarding?.upnCampus, activeTrack])
  const companion = user?.companion ?? 'nori'
  const campusCode = onboarding?.upnCampus?.toLowerCase() ?? ''
  const campusFullName = campusCode ? campusNames[campusCode.toUpperCase()] ?? '' : ''
  const totalLessons = topics.reduce((sum, topic) => sum + topic.lessons.length, 0)

  let backgroundHue = hueFromHex(accent) - 250
  if (backgroundHue > 180) backgroundHue -= 360
  if (backgroundHue < -180) backgroundHue += 360

  const hour = new Date().getHours()
  const greeting = hour < 11 ? 'Selamat pagi' : hour < 15 ? 'Selamat siang' : hour < 18 ? 'Selamat sore' : 'Selamat malam'

  const topicStates = scopedTopics.map((topic) => {
    const lessonIds = topic.lessons.map((lesson) => lesson.id)
    const done = lessonIds.filter((id) => completed.includes(id)).length
    const lessonValue = lessonIds.length ? Math.round((done / lessonIds.length) * 100) : 0
    const quiz = quizResults.find((result) => result.quizId === topic.quizId)
    const quizValue = quiz ? Math.round((quiz.score / quiz.total) * 100) : 0
    return { topic, done, total: lessonIds.length, percent: Math.round((lessonValue + quizValue) / 2) }
  })
  const recommendedIds = new Set(recommendedTopics.map((topic) => topic.id))
  const topicsWithLessons = topicStates.filter((state) => state.topic.lessons.length > 0)
  const playableStates = topicsWithLessons.length ? topicsWithLessons : topicStates
  const active = activeTrack === 'semua'
    ? playableStates.find((t) => t.done > 0 && t.done < t.total)
      ?? playableStates.find((t) => t.done < t.total)
      ?? playableStates[0]
    : playableStates.find((t) => recommendedIds.has(t.topic.id) && t.done > 0 && t.done < t.total)
      ?? playableStates.find((t) => recommendedIds.has(t.topic.id) && t.done < t.total)
      ?? playableStates.find((t) => t.done > 0 && t.done < t.total)
      ?? playableStates.find((t) => t.done < t.total)
      ?? playableStates[0]
  const firstLesson = active?.topic.lessons[0]

  const activity = lastSevenDays().map((day) => ({
    day: day.label,
    quizzes: quizResults.filter((result) => result.completedAt.slice(0, 10) === day.key).length,
  }))
  const hasActivity = activity.some((day) => day.quizzes > 0)

  const scoreBuckets = useMemo(() => {
    const buckets = [
      { label: 'Sangat baik', value: 0, color: 'var(--success)' },
      { label: 'Cukup', value: 0, color: 'var(--warning)' },
      { label: 'Perlu latihan', value: 0, color: 'var(--danger)' },
    ]
    quizResults.forEach((result) => {
      const percent = result.total ? Math.round((result.score / result.total) * 100) : 0
      if (percent >= 80) buckets[0].value += 1
      else if (percent >= 50) buckets[1].value += 1
      else buckets[2].value += 1
    })
    return buckets
  }, [quizResults])
  const hasScores = scoreBuckets.some((bucket) => bucket.value > 0)
  const scoreChartData = scoreBuckets.filter((bucket) => bucket.value > 0)

  const weekTotal = activity.reduce((sum, day) => sum + day.quizzes, 0)
  const activeDays = activity.filter((day) => day.quizzes > 0).length
  const avgPerDay = (weekTotal / 7).toLocaleString('id-ID', { maximumFractionDigits: 1 })
  const avgScore = quizResults.length
    ? Math.round(quizResults.reduce((sum, result) => sum + (result.total ? (result.score / result.total) * 100 : 0), 0) / quizResults.length)
    : 0

  const dailyQuest = quests.find((quest) => quest.id === 'qd1')
  const questDone = Math.min(completed.length, dailyQuest?.target ?? 1)

  const focusHistory = useFocusStore((state) => state.history) ?? []
  const dailyGoal = onboarding?.dailyGoal ?? 10
  const todayKey = new Date().toISOString().slice(0, 10)
  const focusMinutesToday = focusHistory
    .filter((session) => session.completedAt.slice(0, 10) === todayKey)
    .reduce((total, session) => total + session.minutes, 0)
  const targetPercent = dailyGoal > 0 ? Math.min(100, Math.round((focusMinutesToday / dailyGoal) * 100)) : 100

  if (!active) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-4">
        <EmptyState
          title="Belum ada materi"
          description="Topik yang tersedia belum punya modul. Coba muat ulang atau pilih topik lain."
          action={<Link to="/app/explore">Kembali ke Explore</Link>}
        />
      </div>
    )
  }

  return (
    <div className="space-y-7">
      <div>
        <h1 className="font-display text-2xl font-extrabold sm:text-3xl">{greeting}{user?.name ? `, ${user.name.split(' ')[0]}` : ''}</h1>
        <p className="mt-1 text-sm text-muted">Lanjutkan dari tempat kamu berhenti terakhir kali.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Target size={19} />}
          label="Kampus target"
          value={campusCode ? campusCode.toUpperCase() : '—'}
          hint={campusCode ? (campusFullName.replace(/"/g, '') || 'kampus UPN') : 'Lengkapi onboarding dulu'}
          title={campusCode ? `${campusFullName || 'kampus UPN'} · sesuai pendaftaranmu` : 'Kampus belum diatur'}
        />
        <StatCard icon={<Flame size={19} />} label="Streak saat ini" value={`${user?.streak ?? 0} hari`} hint={`Terlama ${user?.longestStreak ?? 0} hari`} />
        <StatCard icon={<Lightning size={19} />} label="Total XP" value={(user?.xp ?? 0).toLocaleString('id-ID')} hint={`Level ${user?.level ?? 1}`} />
        <StatCard icon={<Trophy size={19} />} label="Pelajaran selesai" value={completed.length} hint={totalLessons > 0 ? `dari ${totalLessons} modul` : 'Dari seluruh modul yang tersedia'} />
      </div>

      <section className="card flex flex-wrap items-center gap-4">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Target size={19} /></span>
        <div className="min-w-[170px]">
          <p className="font-display text-sm font-extrabold">Target belajar harianmu</p>
          <p className="mt-0.5 font-display text-xl font-extrabold text-accent">{dailyGoal} menit / hari</p>
          <p className="text-[11px] text-muted">Diatur saat onboarding · {focusMinutesToday} menit selesai hari ini</p>
        </div>
        <div className="min-w-[180px] flex-1">
          <ProgressBar value={targetPercent} />
          <p className="mt-1.5 text-[11px] font-bold text-muted">
            {focusMinutesToday >= dailyGoal ? 'Target hari ini tercapai' : `Kurang ${dailyGoal - focusMinutesToday} menit lagi`}
          </p>
        </div>
        <Link to={`/app/focus?minutes=${dailyGoal}`} className="btn btn-soft !text-xs">Mulai fokus</Link>
      </section>

      <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-12">
        <section className="flex flex-col lg:col-span-7">
          <div className="card relative flex-1 overflow-hidden !p-5 sm:!p-6 min-h-[190px] lg:h-[210px]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/assets/evenlyns/continue-learning-bg.svg')",
                filter: `hue-rotate(${backgroundHue}deg)`,
              }}
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/40 via-black/15 to-black/5" aria-hidden="true" />
            <div className="relative z-10 text-white">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-extrabold">Lanjutkan belajar</h2>
                  <p className="mt-1 text-xs text-white/75">Ambil kembali materi yang sedang kamu jalani.</p>
                </div>
                <Link to="/app/journey" className="shrink-0 text-xs font-bold text-white/90 hover:underline">Journey</Link>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-white/15 sm:h-24 sm:w-40">
                  <div className="absolute inset-0 grid place-items-center text-white"><BookOpen size={36} /></div>
                  <img src={companionAssets[companion]} alt="" aria-hidden="true" className="absolute -bottom-1 right-1 h-12 w-12 object-contain" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-extrabold uppercase tracking-wide text-white/75">Sedang berjalan</p>
                  <h3 className="mt-1 font-display text-lg font-extrabold">{active.topic.title}</h3>
                  <p className="mt-1 text-xs text-white/75">Modul {Math.min(active.done + 1, active.total)} dari {active.total}, {active.topic.duration} menit</p>
                  <div className="mt-3 flex items-center gap-3">
                    <ProgressBar value={active.percent} tone="rgba(255,255,255,.9)" className="flex-1 !h-2 !bg-white/25" />
                    <span className="text-xs font-bold text-white">{active.percent}%</span>
                  </div>
                  {firstLesson ? (
                    <Link to={`/app/learn/${firstLesson.id}`} className="btn mt-3 min-h-10 !bg-white !py-2 !text-[#153382]">Lanjutkan <ArrowRight size={15} /></Link>
                  ) : (
                    <span className="mt-3 inline-flex w-fit items-center rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white/90">Belum ada modul untuk topik ini</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="flex flex-col lg:col-span-5">
          <div className="card flex flex-1 flex-col !p-4 min-h-[190px] lg:h-[210px]">
            <div className="mb-3 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-extrabold">Quest harian</h2>
                <p className="mt-1 text-xs text-muted">Satu tantangan kecil untuk hari ini.</p>
              </div>
              <Link to="/app/quest" className="shrink-0 text-xs font-bold text-accent hover:underline">Semua quest</Link>
            </div>
            <Link
              to="/app/quest"
              className="flex flex-1 flex-col rounded-2xl border border-line bg-bg/40 p-3 transition-colors hover:border-accent/50"
            >
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warning/15 text-warning"><Target size={19} /></span>
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold">{dailyQuest?.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted">{dailyQuest?.description}</p>
                </div>
              </div>
              {questDone < (dailyQuest?.target ?? 1) ? (
                <>
                  <div className="mt-3 flex items-center gap-3">
                    <ProgressBar value={(questDone / (dailyQuest?.target ?? 1)) * 100} className="flex-1" />
                    <span className="text-xs font-bold">{questDone}/{dailyQuest?.target ?? 1}</span>
                  </div>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-3">
                    <span className="text-xs font-bold text-accent">+{dailyQuest?.reward ?? 0} XP</span>
                    <span className="btn btn-primary !px-3 !py-1.5 !text-[11px]">Buka quest <ArrowRight size={13} /></span>
                  </div>
                </>
              ) : (
                <p className="mt-auto pt-3 text-xs font-bold text-success">Quest ini sudah selesai.</p>
              )}
            </Link>
          </div>
        </section>

        <section className="flex flex-col lg:col-span-7">
          <div className="card flex flex-1 flex-col !p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-extrabold">Aktivitas kuis</h2>
                <p className="mt-1 text-xs text-muted">Kuis tujuh hari terakhir dan distribusi skormu.</p>
              </div>
              <Link to="/app/skill-passport" className="shrink-0 text-xs font-bold text-accent hover:underline">Detail</Link>
            </div>

            {!hasActivity && !hasScores ? (
              <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-2xl bg-bg py-12 text-center">
                <p className="text-sm font-semibold">Belum ada kuis selesai</p>
                <p className="mt-1 text-xs text-muted">Grafik terisi setelah kamu menyelesaikan kuis.</p>
              </div>
            ) : (
              <div className="mt-3 grid flex-1 gap-3 sm:grid-cols-2">
                <div className="flex min-w-0 flex-col rounded-2xl border border-line p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-muted">Kuis per hari</p>
                    <p className="text-[11px] font-extrabold text-accent">{weekTotal} kuis</p>
                  </div>
                  <div className="mt-3 min-h-44 flex-1">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={activity} margin={{ top: 20, right: 8, left: -24, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="4 6" />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} interval={0} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                        <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={44} tick={{ fontSize: 10, fill: 'var(--muted)' }} domain={[0, (dataMax: number) => Math.max(1, dataMax)]} />
                        <Tooltip cursor={{ fill: 'var(--accent-soft)' }} contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }} />
                        <Bar
                          dataKey="quizzes"
                          name="Kuis"
                          fill="var(--accent)"
                          radius={[8, 8, 4, 4]}
                          maxBarSize={36}
                          label={{ position: 'top', fontSize: 11, fontWeight: 700, fill: 'var(--muted)', formatter: (value) => (Number(value) > 0 ? value : '') }}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <p className="mt-3 border-t border-line pt-2.5 text-[11px] font-bold text-muted">
                    Rata-rata {avgPerDay} kuis per hari · {activeDays} hari aktif
                  </p>
                </div>

                <div className="flex min-w-0 flex-col rounded-2xl border border-line p-4">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[11px] font-extrabold text-muted">Distribusi skor</p>
                    <p className="text-[11px] font-extrabold text-accent">Rata-rata {avgScore}%</p>
                  </div>
                  <div className="relative mt-3 flex min-h-44 flex-1 items-center justify-center">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={scoreChartData} dataKey="value" innerRadius="36%" outerRadius="78%" paddingAngle={4} stroke="none">
                          {scoreChartData.map((bucket) => <Cell key={bucket.label} fill={bucket.color} />)}
                        </Pie>
                        <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 grid place-items-center">
                      <div className="text-center">
                        <p className="font-display text-2xl font-extrabold leading-none">{quizResults.length}</p>
                        <p className="mt-1 text-[10px] text-muted">kuis selesai</p>
                      </div>
                    </div>
                  </div>
                  <div className="mt-3 space-y-1.5 border-t border-line pt-2.5">
                    {scoreBuckets.map((bucket) => (
                      <div key={bucket.label} className="flex items-center gap-2 text-[11px]">
                        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: bucket.color }} />
                        <span className="font-semibold text-muted">{bucket.label}</span>
                        <span className="ml-auto font-extrabold">{bucket.value}</span>
                        <span className="w-10 text-right font-bold text-muted">
                          {quizResults.length ? Math.round((bucket.value / quizResults.length) * 100) : 0}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="flex flex-col lg:col-span-5">
          <div className="card relative flex flex-1 flex-col overflow-hidden !p-4 aspect-[800/770]">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-cover bg-center"
              style={{
                backgroundImage: "url('/assets/evenlyns/bg-my-companion.svg')",
                filter: `hue-rotate(${backgroundHue}deg)`,
              }}
            />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-display text-sm font-extrabold text-[#153382]">My Companion</h2>
                <p className="mt-1 text-xs text-[#5D7198]">Teman belajar yang menemani perjalananmu.</p>
              </div>
              <Link to="/app/companion" className="shrink-0 text-xs font-bold text-[#4E85FD] hover:underline">Lihat companion</Link>
            </div>
            <img
              src={companionAssets[companion]}
              alt=""
              aria-hidden="true"
              className="absolute left-[31%] top-[34%] z-10 h-28 w-28 -translate-x-1/2 object-contain drop-shadow-[0_10px_16px_rgba(15,35,82,.2)]"
            />
            <div className="absolute left-[31%] top-[54%] z-10 w-56 -translate-x-1/2 rounded-xl bg-white/90 px-3 py-2 text-center text-[#153382] shadow-card backdrop-blur-sm">
              <p className="font-display text-sm font-extrabold">{companions.find((c) => c.id === companion)?.name ?? 'Companion'}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#5D7198]">Sudah {completed.length} modul selesai. Jaga streak {user?.streak ?? 0} hari kamu.</p>
            </div>
          </div>
        </section>
      </div>

      <section>
        <SectionHeader
          title="Pilih topik"
          subtitle={onboarding?.upnCampus
            ? `Rekomendasi untuk ${campusFullName || 'kampus kamu'}. Silakan pilih topik yang ingin kamu pelajari.`
            : 'Topik yang bisa kamu mulai dari katalog Evenlyns.'}
          href="/app/explore"
          linkLabel="Jelajahi"
        />
        <div className="grid gap-3 sm:grid-cols-2">
          {(recommendedTopics.length ? recommendedTopics : scopedTopics.slice(0, 3)).map((topic) => (
            <Link key={topic.id} to={`/app/topic/${topic.slug}`} className="card group flex items-center gap-3 transition-transform hover:-translate-y-0.5 hover:shadow-hover">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl text-accent" style={{ background: topic.soft }}><BookOpen size={20} /></span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold">{topic.title}</p>
                <p className="mt-0.5 text-xs text-muted">{topic.difficulty} · {topic.duration} menit</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  )
}
