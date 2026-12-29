import { useCallback, useEffect, useMemo, useState } from 'react'
import { BookOpen, Flame, ArrowsClockwise, MagnifyingGlass, ShieldCheck, UserCircleCheck, UserCircleMinus, Users, Lightning } from '@phosphor-icons/react'
import { Pagination } from '@/components/Pagination'
import { Select } from '@/components/Select'
import { Avatar, EmptyState, StatCard } from '@/components/ui'
import { adminEmails } from '@/lib/adminAuth'
import { fetchAdminAccess } from '@/lib/adminAccess'
import { fetchAdminUsers, type AdminUser, type AdminUsersResult } from '@/lib/adminUsers'
import { cn, formatNumber } from '@/lib/utils'

const dateFormat = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
const formatDate = (value: string | null) => value ? dateFormat.format(new Date(value)) : '-'
const week = 7 * 24 * 60 * 60 * 1000
const PAGE_SIZE = 10

type Filter = 'semua' | 'onboarding' | 'belum' | 'admin'

export default function AdminUsers() {
  const [result, setResult] = useState<AdminUsersResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('semua')
  const [page, setPage] = useState(1)
  const [adminEmailSet, setAdminEmailSet] = useState<Set<string>>(() => new Set(adminEmails))

  useEffect(() => { setPage(1) }, [query, filter])

  useEffect(() => {
    void fetchAdminAccess(null).then((access) => setAdminEmailSet(new Set(access.emails.map((item) => item.toLowerCase()))))
  }, [])

  const load = useCallback(async () => {
    setLoading(true)
    setResult(await fetchAdminUsers())
    setLoading(false)
  }, [])

  useEffect(() => { void load() }, [load])

  const users = result?.status === 'ready' ? result.users : []
  const onboarded = users.filter((user) => user.onboardingDone).length
  const admins = users.filter((user) => adminEmailSet.has(user.email.toLowerCase())).length
  const active = users.filter((user) => user.lastSignInAt && Date.now() - new Date(user.lastSignInAt).getTime() < week).length

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    return users.filter((user) => {
      const matchesTerm = !term || [user.name, user.username, user.email].some((value) => value.toLowerCase().includes(term))
      if (!matchesTerm) return false
      if (filter === 'onboarding') return user.onboardingDone
      if (filter === 'belum') return !user.onboardingDone
      if (filter === 'admin') return adminEmailSet.has(user.email.toLowerCase())
      return true
    })
  }, [adminEmailSet, users, query, filter])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageUsers = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)

  const stats = [
    { label: 'Total terdaftar', value: formatNumber(users.length), icon: Users },
    { label: 'Sudah onboarding', value: formatNumber(onboarded), icon: UserCircleCheck },
    { label: 'Aktif 7 hari terakhir', value: formatNumber(active), icon: Flame },
    { label: 'Akun admin', value: formatNumber(admins), icon: ShieldCheck },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="pill"><Users size={13} /> Manajemen Pengguna</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Pengguna Terdaftar</h1>
          <p className="mt-1.5 text-sm text-muted">Pantau akun yang sudah mendaftar dan progres awal mereka di Evenlyns.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="btn btn-outline !text-xs" aria-label="Muat ulang daftar pengguna">
          <ArrowsClockwise size={14} className={loading ? 'animate-spin' : ''} /> Muat ulang
        </button>
      </div>

      {result?.status === 'unconfigured' && (
        <EmptyState
          icon={<Users size={24} />}
          title="Supabase belum dikonfigurasi"
          description="Data pengguna tersimpan di Supabase. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env.local, lalu jalankan migrasi 0002_admin_users.sql untuk mengaktifkan halaman ini."
        />
      )}

      {result?.status === 'error' && (
        <EmptyState
          icon={<ShieldCheck size={24} />}
          title="Daftar pengguna belum bisa diakses"
          description={`${result.message}. Pastikan migrasi 0002_admin_users.sql sudah dijalankan dan email admin terdaftar di tabel public.admin_emails.`}
          action={<button onClick={() => void load()} className="btn btn-primary !text-xs"><ArrowsClockwise size={14} /> Coba lagi</button>}
        />
      )}

      {result?.status === 'ready' && users.length === 0 && (
        <EmptyState
          icon={<UserCircleMinus size={24} />}
          title="Belum ada pengguna terdaftar"
          description="Akun yang mendaftar melalui Supabase Auth akan muncul di sini setelah profilnya dibuat."
          action={<button onClick={() => void load()} className="btn btn-outline !text-xs"><ArrowsClockwise size={14} /> Muat ulang</button>}
        />
      )}

      {loading && !result && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="card animate-pulse">
              <p className="text-xs text-muted">{stat.label}</p>
              <p className="mt-2 font-display text-xl font-extrabold">-</p>
            </div>
          ))}
        </div>
      )}

      {result?.status === 'ready' && users.length > 0 && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {stats.map((stat) => {
              const Icon = stat.icon
              return <StatCard key={stat.label} icon={<Icon size={18} />} label={stat.label} value={stat.value} />
            })}
          </div>

          <div className="card !p-0">
            <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative w-full sm:max-w-xs">
                <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari nama, username, atau email"
                  aria-label="Cari pengguna"
                  className="input !py-2 !pl-9 text-sm"
                />
              </div>
              <Select
                label="Filter pengguna"
                value={filter}
                onChange={(value) => setFilter(value as Filter)}
                className="!w-auto !py-2 text-sm sm:!w-48"
                options={[
                  { value: 'semua', label: 'Semua pengguna' },
                  { value: 'onboarding', label: 'Sudah onboarding' },
                  { value: 'belum', label: 'Belum onboarding' },
                  { value: 'admin', label: 'Admin' },
                ]}
              />
            </div>

            {visible.length === 0 ? (
              <div className="px-4 py-12 text-center text-sm text-muted">Tidak ada pengguna yang cocok dengan pencarian ini.</div>
            ) : (
              <ul className="divide-y divide-line">
                {pageUsers.map((user, index) => <UserRow key={user.id} user={user} number={(currentPage - 1) * PAGE_SIZE + index + 1} adminEmailSet={adminEmailSet} />)}
              </ul>
            )}
            <Pagination
              page={currentPage}
              totalPages={totalPages}
              total={visible.length}
              pageSize={PAGE_SIZE}
              onChange={setPage}
            />
          </div>
        </>
      )}
    </div>
  )
}

function UserRow({ user, number, adminEmailSet }: { user: AdminUser; number: number; adminEmailSet: Set<string> }) {
  const isAdmin = adminEmailSet.has(user.email.toLowerCase())
  return (
    <li className="grid grid-cols-1 items-center gap-3 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="flex min-w-0 items-center gap-3">
        <span className="w-6 shrink-0 text-right font-mono text-xs font-bold text-muted" title={`Urutan ke-${number}`}>{number}</span>
        <Avatar name={user.name} color={user.avatar} size={38} />
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 truncate text-sm font-bold">
            {user.name}
            {isAdmin && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-extrabold uppercase text-accent">Admin</span>}
          </p>
          <p className="truncate text-xs text-muted">@{user.username || 'learner'} · {user.email || 'email tidak tersedia'}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pl-[74px] text-xs text-muted sm:justify-end sm:pl-0">
        <span className="inline-flex items-center gap-1.5" title="Level"><ShieldCheck size={14} /> Lv {user.level}</span>
        <span className="inline-flex items-center gap-1.5" title="Total XP"><Lightning size={14} /> {formatNumber(user.xp)}</span>
        <span className="inline-flex items-center gap-1.5" title="Streak"><Flame size={14} /> {user.streak}</span>
        <span className="inline-flex items-center gap-1.5" title="Modul selesai"><BookOpen size={14} /> {user.lessonsCompleted}</span>
        <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-extrabold', user.onboardingDone ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning')}>
          {user.onboardingDone ? 'Onboarding selesai' : 'Belum onboarding'}
        </span>
        <span className="hidden w-28 text-right lg:inline" title="Terdaftar">{formatDate(user.createdAt)}</span>
        <span className="hidden w-28 text-right lg:inline" title="Login terakhir">{formatDate(user.lastSignInAt)}</span>
      </div>
    </li>
  )
}
