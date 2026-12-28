import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, BookOpen, ClipboardText, Database, Users } from '@phosphor-icons/react'
import { achievements, games, quests, universes } from '@/data/content'
import { fetchAdminUsers, type AdminUser } from '@/lib/adminUsers'
import { fetchAdminRegistrations } from '@/lib/registrationApi'
import { useContentStore, useQuizzes, useTopics } from '@/store/useContentStore'

const dayFormat = new Intl.DateTimeFormat('id-ID', { weekday: 'short' })
const tooltipStyle = { background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 12, fontSize: 12 }

export default function AdminDashboard() {
  const topics = useTopics()
  const quizzes = useQuizzes()
  const overrides = useContentStore((s) => s.topicOverrides)
  const [users, setUsers] = useState<AdminUser[] | null>(null)
  const [registrationCount, setRegistrationCount] = useState<number | null>(null)

  useEffect(() => {
    let active = true
    void fetchAdminUsers().then((result) => {
      if (active) setUsers(result.status === 'ready' ? result.users : [])
    })
    void fetchAdminRegistrations()
      .then((rows) => { if (active) setRegistrationCount(rows.length) })
      .catch(() => { if (active) setRegistrationCount(0) })
    return () => { active = false }
  }, [])

  const customTopics = Object.values(overrides)
  const totalQuestions = quizzes.reduce((sum, quiz) => sum + quiz.questions.length, 0)

  const registration = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const days = Array.from({ length: 7 }, (_, index) => {
      const start = new Date(today)
      start.setDate(start.getDate() - (6 - index))
      const end = new Date(start)
      end.setDate(end.getDate() + 1)
      return { label: dayFormat.format(start), start, end, daftar: 0 }
    })
    for (const user of users ?? []) {
      const created = new Date(user.createdAt)
      const slot = days.find((day) => created >= day.start && created < day.end)
      if (slot) slot.daftar += 1
    }
    return days.map(({ label, daftar }) => ({ label, daftar }))
  }, [users])

  const contentByTrack = useMemo(() => universes.map((universe) => ({
    label: universe.title,
    topik: topics.filter((topic) => topic.track === universe.track).length,
    accent: universe.accent,
  })), [topics])

  const stats = [
    { label: 'Pengguna terdaftar', value: users?.length ?? '-', icon: Users, to: '/admin/users' },
    { label: 'Pendaftaran siswa', value: registrationCount ?? '-', icon: ClipboardText, to: '/admin/registrations' },
    { label: 'Topik aktif', value: topics.length, icon: BookOpen, to: '/admin/content' },
    { label: 'Kuis aktif', value: quizzes.length, icon: ClipboardText, to: '/admin/content' },
    { label: 'Pertanyaan', value: totalQuestions, icon: Database, to: '/admin/content' },
  ]

  return (
    <div className="space-y-6">
      <div>
        <span className="pill"><Database size={13} /> Admin Dashboard</span>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Panel Pengelola</h1>
        <p className="mt-1.5 text-sm text-muted">Ringkasan konten yang dipakai seluruh aplikasi Evenlyns.</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <Link key={stat.label} to={stat.to} className="card flex items-center gap-3 transition-colors hover:bg-surface-2">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Icon size={19} /></span>
              <div>
                <p className="font-display text-xl font-extrabold">{stat.value}</p>
                <p className="text-[11px] font-bold text-muted">{stat.label}</p>
              </div>
            </Link>
          )
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
        <div className="card">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="section-title">Catatan pendaftaran</h2>
              <p className="mt-1 text-xs text-muted">Akun baru dalam tujuh hari terakhir.</p>
            </div>
            <Link to="/admin/users" className="shrink-0 text-xs font-bold text-accent hover:underline">Detail</Link>
          </div>
          <div className="mt-3 h-64">
            {users === null ? (
              <div className="grid h-full animate-pulse place-items-center rounded-2xl bg-bg text-xs font-semibold text-muted">Memuat catatan...</div>
            ) : users.length === 0 ? (
              <div className="grid h-full place-items-center rounded-2xl bg-bg text-center">
                <div>
                  <p className="text-sm font-semibold">Belum ada pendaftaran</p>
                  <p className="mt-1 text-xs text-muted">Grafik terisi setelah akun baru mendaftar.</p>
                </div>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={registration} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                  <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                  <Tooltip cursor={{ fill: 'var(--accent-soft)' }} contentStyle={tooltipStyle} />
                  <Bar dataKey="daftar" name="Pendaftar" fill="var(--accent)" radius={[8, 8, 4, 4]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
        <div className="card">
          <h2 className="section-title">Topik per jalur</h2>
          <p className="mt-1 text-xs text-muted">Sebaran materi yang dipakai seluruh aplikasi.</p>
          <div className="mt-3 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={contentByTrack} layout="vertical" margin={{ top: 0, right: 12, left: 0, bottom: 0 }}>
                <XAxis type="number" allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                <YAxis type="category" dataKey="label" width={58} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} />
                <Tooltip cursor={{ fill: 'var(--accent-soft)' }} contentStyle={tooltipStyle} />
                <Bar dataKey="topik" name="Topik" radius={[0, 8, 8, 0]} maxBarSize={18}>
                  {contentByTrack.map((entry) => <Cell key={entry.label} fill={entry.accent} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="card">
          <h2 className="section-title">Aksi cepat</h2>
          <p className="mt-1.5 text-sm text-muted">Kelola materi, soal, dan pantau pengguna tanpa mengubah kode aplikasi.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/admin/registrations" className="btn btn-primary !text-xs">Kelola Pendaftaran <ArrowRight size={14} /></Link>
            <Link to="/admin/programs" className="btn btn-outline !text-xs">Kelola Program</Link>
            <Link to="/admin/content" className="btn btn-outline !text-xs">Buka Kelola Konten</Link>
            <Link to="/admin/users" className="btn btn-outline !text-xs"><Users size={14} /> Lihat Pengguna</Link>
          </div>
        </div>
        <div className="card">
          <h2 className="section-title">Konten bawaan</h2>
          <div className="mt-3 space-y-2 text-sm text-muted">
            <p>{quests.length} quest tersedia</p>
            <p>{games.length} game edukatif tersedia</p>
            <p>{achievements.length} pencapaian tersedia</p>
          </div>
        </div>
      </div>

      <div className="card">
        <h2 className="section-title">Topik hasil edit admin</h2>
        {customTopics.length === 0 ? (
          <p className="mt-2 text-sm text-muted">Belum ada topik yang diubah atau ditambahkan. Semua konten masih memakai versi bawaan.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {customTopics.map((topic) => (
              <div key={topic.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{topic.title}</p>
                  <p className="text-[11px] text-muted">{topic.track.toUpperCase()} · {topic.lessons.length} modul</p>
                </div>
                <Link to="/admin/content" className="text-xs font-bold text-accent hover:underline">Kelola</Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
