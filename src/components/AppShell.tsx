import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { Bell, Bookmark, Check, CaretDown, Question, Compass, Flame, GameController, House, List, SidebarSimple, Sidebar, Path, Scroll, MagnifyingGlass, Gear, Cat, Timer, UserCircle, Users, X, Lightning } from '@phosphor-icons/react'
import { cn, formatNumber } from '@/lib/utils'
import { useActiveTrack } from '@/lib/activeTrack'
import { useNotificationFeed } from '@/lib/useNotificationFeed'
import { useFocusOwner } from '@/store/useFocusStore'
import { useAppStore } from '@/store/useAppStore'
import { Logo } from '@/components/Illustrations'
import { Avatar } from '@/components/ui'
import { AccountMenu } from '@/components/AccountMenu'
import { FocusTimerBridge } from '@/components/FocusTimerBridge'
import { universes } from '@/data/content'

type NavEntry = { to: string; label: string; icon: typeof House; end?: boolean }

const homeNav: NavEntry = { to: '/app', label: 'Home', icon: House, end: true }

const mainNav: NavEntry[] = [
  { to: '/app/explore', label: 'Explore', icon: Compass },
  { to: '/app/journey', label: 'Journey', icon: Path },
  { to: '/app/games', label: 'Games', icon: GameController },
  { to: '/app/quest', label: 'Quest', icon: Scroll },
  { to: '/app/focus', label: 'Fokus', icon: Timer },
  { to: '/app/koleksi', label: 'Koleksi', icon: Bookmark },
  { to: '/app/friends', label: 'Friends', icon: Users },
]

const bottomNav: NavEntry[] = [
  { to: '/app/companion', label: 'Companion', icon: Cat },
  { to: '/app/profile', label: 'Profile', icon: UserCircle },
  { to: '/app/settings', label: 'Settings', icon: Gear },
]

const mobileNav: NavEntry[] = [
  { to: '/app', label: 'Home', icon: House, end: true },
  { to: '/app/explore', label: 'Explore', icon: Compass },
  { to: '/app/journey', label: 'Journey', icon: Path },
  { to: '/app/games', label: 'Games', icon: GameController },
  { to: '/app/friends', label: 'Friends', icon: Users },
]

function NavItem({ item, onClick, compact }: { item: NavEntry; onClick?: () => void; compact?: boolean }) {
  const Icon = item.icon
  return (
    <NavLink
      to={item.to}
      end={item.end}
      onClick={onClick}
      title={compact ? item.label : undefined}
      aria-label={compact ? item.label : undefined}
      className={({ isActive }) => cn(
        'group relative flex items-center rounded-xl text-sm font-semibold transition-all duration-200',
        compact ? 'justify-center px-0 py-3' : 'gap-3 px-3 py-2.5',
        isActive
          ? 'bg-accent-soft text-accent'
          : 'text-muted hover:bg-accent-soft/60 hover:text-ink',
      )}
    >
      <Icon size={19} className="shrink-0 transition-transform duration-200 group-hover:scale-110" />
      {!compact && <span>{item.label}</span>}
    </NavLink>
  )
}

const sectionText = 'text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted/70'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <p className={cn('mb-2 px-3', sectionText)}>{children}</p>
}

function SectionToggle({ label, open, onToggle }: { label: string; open: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className={cn('mb-2 flex w-full items-center justify-between px-3 transition-colors hover:text-ink', sectionText)}
    >
      <span>{label}</span>
      <CaretDown size={13} className={cn('shrink-0 transition-transform', open && 'rotate-180')} />
    </button>
  )
}

export function AppShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('evenlyns:sidebar-collapsed') === '1' } catch { return false }
  })
  const [query, setQuery] = useState('')
  const [activeTrack, setActiveTrack] = useActiveTrack()
  const [trackOpen, setTrackOpen] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(true)
  const [akunOpen, setAkunOpen] = useState(true)
  const navigate = useNavigate()
  const user = useAppStore((s) => s.user)
  const signOut = useAppStore((s) => s.signOut)
  const { unread } = useNotificationFeed()
  useFocusOwner()

  useEffect(() => {
    try { localStorage.setItem('evenlyns:sidebar-collapsed', collapsed ? '1' : '0') } catch { /* storage opsional */ }
  }, [collapsed])

  useEffect(() => {
    if (!trackOpen) return
    const onPointerDown = (event: MouseEvent) => {
      if (!trackRef.current?.contains(event.target as Node)) setTrackOpen(false)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setTrackOpen(false)
    }
    document.addEventListener('mousedown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('mousedown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [trackOpen])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  const handleLogout = async () => {
    const { supabase } = await import('@/lib/supabase')
    if (supabase) await supabase.auth.signOut({ scope: 'global' })
    signOut()
    navigate('/masuk')
  }

  const submitSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (query.trim()) {
      navigate(`/app/search?q=${encodeURIComponent(query.trim())}`)
      setQuery('')
    }
  }

  const currentUniverse = universes.find((u) => u.track === activeTrack)

  const withTrack = (item: NavEntry): NavEntry => {
    const scoped = ['/app/explore', '/app/journey', '/app/games', '/app/quest']
    return activeTrack !== 'semua' && scoped.includes(item.to)
      ? { ...item, to: `${item.to}?track=${activeTrack}` }
      : item
  }

  const renderSidebar = (compact: boolean, onClose?: () => void) => (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto px-3 py-5">
      <div className={cn('mb-7 flex items-center', compact ? 'justify-center' : 'justify-between px-2')}>
        <Link to="/app" onClick={onClose} aria-label="Evenlyns home"><Logo compact={compact} /></Link>
        {onClose ? (
          <button
            onClick={onClose}
            className="grid h-9 w-9 place-items-center rounded-xl text-muted transition-colors hover:bg-accent-soft hover:text-ink"
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
        ) : !compact ? (
          <button
            onClick={() => setCollapsed(true)}
            className="grid h-9 w-9 place-items-center rounded-xl text-muted transition-colors hover:bg-accent-soft hover:text-ink"
            aria-label="Ciutkan sidebar"
            title="Ciutkan sidebar"
          >
            <SidebarSimple size={19} />
          </button>
        ) : null}
      </div>

      {!compact && (
        <div className="relative mb-5" ref={trackRef}>
          <SectionLabel>Jalur belajar</SectionLabel>
          <button
            type="button"
            onClick={() => setTrackOpen((open) => !open)}
            aria-haspopup="listbox"
            aria-expanded={trackOpen}
            className="flex w-full items-center gap-2.5 rounded-xl border border-line bg-bg px-3 py-2.5 text-left transition-colors hover:bg-surface"
          >
            <span className="min-w-0 flex-1 truncate text-xs font-bold">
              {activeTrack === 'semua' ? 'Semua jalur' : currentUniverse?.title}
            </span>
            <CaretDown size={15} className={cn('shrink-0 text-muted transition-transform', trackOpen && 'rotate-180')} />
          </button>

          {trackOpen && (
            <div
              role="listbox"
              aria-label="Pilih jalur belajar"
              className="absolute left-0 right-0 top-full z-40 mt-1 max-h-72 overflow-y-auto rounded-2xl border border-line bg-surface p-1.5 shadow-card"
            >
              <button
                type="button"
                role="option"
                aria-selected={activeTrack === 'semua'}
                onClick={() => { setActiveTrack('semua'); setTrackOpen(false) }}
                className={cn(
                  'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors',
                  activeTrack === 'semua' ? 'font-bold text-ink' : 'text-muted hover:text-ink',
                )}
              >
                <span className="flex-1 text-left">Semua jalur</span>
                {activeTrack === 'semua' && <Check size={14} />}
              </button>
              {universes.map((universe) => (
                <button
                  key={universe.track}
                  type="button"
                  role="option"
                  aria-selected={activeTrack === universe.track}
                  onClick={() => { setActiveTrack(universe.track); setTrackOpen(false) }}
                  className={cn(
                    'flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs transition-colors',
                    activeTrack === universe.track ? 'font-bold text-ink' : 'text-muted hover:text-ink',
                  )}
                >
                  <span className="flex-1 text-left">{universe.title}</span>
                  {activeTrack === universe.track && <Check size={14} />}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mb-1">
        <NavItem item={homeNav} onClick={onClose} compact={compact} />
      </div>

      <div className="h-3" />

      {compact ? (
        <nav className="flex flex-col gap-1" aria-label="Navigasi utama">
          {mainNav.map((item) => <NavItem key={item.to} item={withTrack(item)} onClick={onClose} compact />)}
        </nav>
      ) : (
        <>
          <SectionToggle label="Menu utama" open={menuOpen} onToggle={() => setMenuOpen((v) => !v)} />
          {menuOpen && (
            <>
              <nav className="flex flex-col gap-1" aria-label="Navigasi utama">
                {mainNav.map((item) => <NavItem key={item.to} item={withTrack(item)} onClick={onClose} />)}
              </nav>
            </>
          )}
        </>
      )}

      <div className="h-4" />

      {compact ? (
        <nav className="flex flex-col gap-1" aria-label="Navigasi tambahan">
          {bottomNav.map((item) => <NavItem key={item.to} item={item} onClick={onClose} compact />)}
        </nav>
      ) : (
        <>
          <SectionToggle label="Akun & teman" open={akunOpen} onToggle={() => setAkunOpen((v) => !v)} />
          {akunOpen && (
            <nav className="flex flex-col gap-1" aria-label="Navigasi tambahan">
              {bottomNav.map((item) => <NavItem key={item.to} item={item} onClick={onClose} />)}
            </nav>
          )}
        </>
      )}

      <div className={cn('mt-auto shrink-0', compact ? 'pt-4' : 'pt-5')}>
        <AccountMenu
          name={user?.name ?? 'Learner'}
          email={user?.email ?? ''}
          color={user?.avatar}
          size={34}
          compact={compact}
          placement={compact ? 'right' : 'above'}
          items={[
            { to: '/app/profile', label: 'Profil', icon: UserCircle },
            { to: '/app/settings', label: 'Pengaturan', icon: Gear },
            { to: '/app/help', label: 'Bantuan', icon: Question },
          ]}
          onLogout={() => void handleLogout()}
          onNavigate={onClose}
          footer="Evenlyns v1.0"
        />
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-bg">
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden border-r border-line bg-surface transition-[width] duration-300 ease-in-out lg:block',
          collapsed ? 'w-20' : 'w-60',
        )}
      >
        {renderSidebar(collapsed)}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <button className="absolute inset-0 bg-black/50 backdrop-blur-sm" aria-label="Tutup menu" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface shadow-modal">
            {renderSidebar(false, () => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      <div className={cn('transition-[padding] duration-300 ease-in-out', collapsed ? 'lg:pl-20' : 'lg:pl-60')}>
        <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1240px] items-center gap-3 px-4 md:px-6">
            <button
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink transition-colors hover:bg-accent-soft lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
            >
              <List size={20} />
            </button>
            {collapsed && (
              <button
                className="hidden h-9 w-9 shrink-0 place-items-center rounded-xl text-muted transition-colors hover:bg-accent-soft hover:text-accent lg:grid"
                onClick={() => setCollapsed(false)}
                aria-label="Buka sidebar"
                title="Buka sidebar"
              >
                <Sidebar size={19} />
              </button>
            )}
            <form onSubmit={submitSearch} className="relative min-w-0 flex-1 md:max-w-sm">
              <button type="submit" className="absolute left-3 top-1/2 -translate-y-1/2 text-muted transition-colors hover:text-accent" aria-label="Cari">
                <MagnifyingGlass size={17} />
              </button>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari materi, game, quest..."
                aria-label="Cari"
                className="input !py-2 !pl-9 text-sm"
              />
            </form>
            <div className="ml-auto flex items-center gap-2">
              <FocusTimerBridge />
              <span className="hidden items-center gap-1.5 rounded-full bg-warning/15 px-3 py-1.5 text-xs font-extrabold text-warning sm:inline-flex" title="Streak belajar">
                <Flame size={15} /> {user?.streak ?? 0} Day
              </span>
              <span className="hidden items-center gap-1.5 rounded-full bg-success/15 px-3 py-1.5 text-xs font-extrabold text-success sm:inline-flex" title="Total XP">
                <Lightning size={15} /> {formatNumber(user?.xp ?? 0)}
              </span>
              <span className="hidden rounded-full bg-accent-soft px-3 py-1.5 text-xs font-extrabold text-accent md:inline-flex">Lv {user?.level ?? 1}</span>
              <Link
                to="/app/notifications"
                className="relative grid h-9 w-9 place-items-center rounded-xl text-muted transition-colors hover:bg-accent-soft hover:text-accent"
                aria-label={unread > 0 ? `Notifikasi, ${unread} belum dibaca` : 'Notifikasi'}
              >
                <Bell size={19} />
                {unread > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[9px] font-extrabold text-white ring-2 ring-surface">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              <Link to="/app/profile" aria-label="Profil"><Avatar name={user?.name ?? 'Learner'} color={user?.avatar} size={34} /></Link>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-[1240px] px-4 pb-28 pt-6 md:px-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Navigasi bawah">
        {mobileNav.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => cn('flex min-w-[64px] flex-col items-center gap-1 py-2.5 text-[10px] font-bold', isActive ? 'text-accent' : 'text-muted')}
            >
              {({ isActive }) => (<><Icon size={20} weight={isActive ? 'fill' : 'duotone'} /><span>{item.label}</span></>)}
            </NavLink>
          )
        })}
      </nav>
    </div>
  )
}
