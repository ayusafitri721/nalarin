import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom'
import { CaretDown, Question, ClipboardText, Clock, Database, Stack, SquaresFour, List, SidebarSimple, Sidebar, Gear, ShieldCheck, UserCircle, Users, X, type Icon } from '@phosphor-icons/react'
import { Logo } from '@/components/Illustrations'
import { Avatar } from '@/components/ui'
import { AccountMenu } from '@/components/AccountMenu'
import { adminSupabase } from '@/lib/supabase'
import { useAppStore } from '@/store/useAppStore'
import { useAdminProfile } from '@/store/useAdminProfile'
import { cn } from '@/lib/utils'

type NavEntry = { to: string; label: string; icon: Icon; end?: boolean }

const mainNav: NavEntry[] = [
  { to: '/admin', label: 'Dashboard', icon: SquaresFour, end: true },
  { to: '/admin/registrations', label: 'Pendaftaran', icon: ClipboardText },
  { to: '/admin/programs', label: 'Program', icon: Stack },
  { to: '/admin/content', label: 'Konten', icon: Database },
  { to: '/admin/users', label: 'Pengguna', icon: Users },
  { to: '/admin/audit', label: 'Log Audit', icon: Clock },
]

const settingsNav: NavEntry[] = [
  { to: '/admin/profile', label: 'Profil', icon: UserCircle },
  { to: '/admin/settings', label: 'Pengaturan', icon: Gear },
  { to: '/admin/help', label: 'Bantuan', icon: Question },
]

const mobileNav: NavEntry[] = [
  { to: '/admin', label: 'Dashboard', icon: SquaresFour, end: true },
  { to: '/admin/registrations', label: 'Pendaftaran', icon: ClipboardText },
  { to: '/admin/programs', label: 'Program', icon: Stack },
  { to: '/admin/users', label: 'Pengguna', icon: Users },
  { to: '/admin/settings', label: 'Pengaturan', icon: Gear },
]

const sectionText = 'text-[10px] font-extrabold uppercase tracking-[0.12em] text-muted/70'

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
        isActive ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-accent-soft/60 hover:text-ink',
      )}
    >
      <Icon size={19} className="shrink-0 transition-transform duration-200 group-hover:scale-110" />
      {!compact && <span>{item.label}</span>}
    </NavLink>
  )
}

export default function AdminShell() {
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('evenlyns:admin-sidebar-collapsed') === '1' } catch { return false }
  })
  const [menuOpen, setMenuOpen] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(true)
  const [email, setEmail] = useState('')
  const navigate = useNavigate()
  const signOut = useAppStore((s) => s.signOut)
  const adminName = useAdminProfile((state) => state.name)
  const adminAvatar = useAdminProfile((state) => state.avatar)

  useEffect(() => {
    try { localStorage.setItem('evenlyns:admin-sidebar-collapsed', collapsed ? '1' : '0') } catch { /* opsional */ }
  }, [collapsed])

  useEffect(() => {
    if (!adminSupabase) return
    void adminSupabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? ''))
  }, [])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  const logout = async () => {
    if (adminSupabase) await adminSupabase.auth.signOut({ scope: 'global' })
    signOut()
    navigate('/admin/login', { replace: true })
  }

  const renderSidebar = (compact: boolean, onClose?: () => void) => (
    <div className="flex h-full min-h-0 flex-col overflow-y-auto px-3 py-5">
      <div className={cn('mb-7 flex items-center', compact ? 'justify-center' : 'justify-between px-2')}>
        <Link to="/admin" onClick={onClose} aria-label="Dashboard admin"><Logo compact={compact} /></Link>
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
        <div className="mb-5 px-2">
          <p className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent">
            <ShieldCheck size={12} /> Admin area
          </p>
        </div>
      )}

      {compact ? (
        <nav className="flex flex-col gap-1" aria-label="Navigasi utama admin">
          {mainNav.map((item) => <NavItem key={item.to} item={item} onClick={onClose} compact />)}
        </nav>
      ) : (
        <>
          <SectionToggle label="Menu utama" open={menuOpen} onToggle={() => setMenuOpen((open) => !open)} />
          {menuOpen && (
            <nav className="flex flex-col gap-1" aria-label="Navigasi utama admin">
              {mainNav.map((item) => <NavItem key={item.to} item={item} onClick={onClose} />)}
            </nav>
          )}
        </>
      )}

      <div className="h-4" />

      {compact ? (
        <nav className="flex flex-col gap-1" aria-label="Navigasi pengaturan admin">
          {settingsNav.map((item) => <NavItem key={item.to} item={item} onClick={onClose} compact />)}
        </nav>
      ) : (
        <>
          <SectionToggle label="Pengaturan" open={settingsOpen} onToggle={() => setSettingsOpen((open) => !open)} />
          {settingsOpen && (
            <nav className="flex flex-col gap-1" aria-label="Navigasi pengaturan admin">
              {settingsNav.map((item) => <NavItem key={item.to} item={item} onClick={onClose} />)}
            </nav>
          )}
        </>
      )}

      <div className={cn('mt-auto shrink-0', compact ? 'pt-4' : 'pt-5')}>
        <AccountMenu
          name={adminName}
          email={email || 'Admin'}
          color={adminAvatar}
          size={34}
          compact={compact}
          placement={compact ? 'right' : 'above'}
          items={[
            { to: '/admin/profile', label: 'Akun admin', icon: UserCircle },
            { to: '/admin/settings', label: 'Pengaturan', icon: Gear },
            { to: '/admin/help', label: 'Bantuan', icon: Question },
          ]}
          onLogout={() => void logout()}
          onNavigate={onClose}
          footer="Evenlyns v1.0 · Admin"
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
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi admin">
          <button className="absolute inset-0 bg-black/50 backdrop-blur-sm" aria-label="Tutup menu" onClick={() => setDrawerOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] bg-surface shadow-modal">
            {renderSidebar(false, () => setDrawerOpen(false))}
          </aside>
        </div>
      )}

      <div className={cn('transition-[padding] duration-300 ease-in-out', collapsed ? 'lg:pl-20' : 'lg:pl-60')}>
        <header className="sticky top-0 z-20 border-b border-line bg-surface/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-[1100px] items-center gap-3 px-4 md:px-6">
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
            <button
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink transition-colors hover:bg-accent-soft lg:hidden"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
            >
              <List size={20} />
            </button>
            <p className="text-sm font-bold text-muted">Panel Pengelola Evenlyns</p>
            <Link to="/admin/profile" className="ml-auto rounded-full transition-transform hover:scale-105" aria-label="Profil admin">
              <Avatar name={adminName} color={adminAvatar} size={34} />
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-[1100px] px-4 pb-28 pt-6 md:px-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-line bg-surface/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden" aria-label="Navigasi bawah admin">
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
