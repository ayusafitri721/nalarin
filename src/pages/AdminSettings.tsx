import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Bell, Question, Eye, Key, LinkSimple, SignOut, Monitor, Moon, Palette, ArrowCounterClockwise, ShieldCheck, Sun, UserCircle, Users } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { Toggle } from '@/components/Toggle'
import { accentPresets } from '@/data/content'
import { cn, contrastRatio, isHexColor } from '@/lib/utils'
import { adminSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { useAppStore } from '@/store/useAppStore'
import { useAdminThemeStore } from '@/store/useAdminThemeStore'
import { adminEmails } from '@/lib/adminAuth'
import { fetchAdminAccess, type AdminAccess } from '@/lib/adminAccess'
import { readNotificationPrefs, writeNotificationPrefs } from '@/lib/notificationPrefs'
import { requestNotificationPermission, showBrowserNotification } from '@/lib/notifications'

const sections = [
  { id: 'akun', label: 'Akun admin', icon: UserCircle },
  { id: 'penampilan', label: 'Penampilan', icon: Palette },
  { id: 'notifikasi', label: 'Notifikasi', icon: Bell },
  { id: 'privasi', label: 'Privasi data', icon: ShieldCheck },
  { id: 'keamanan', label: 'Keamanan', icon: Key },
  { id: 'aksesibilitas', label: 'Aksesibilitas', icon: Eye },
  { id: 'terhubung', label: 'Layanan Terhubung', icon: LinkSimple },
  { id: 'bantuan', label: 'Bantuan', icon: Question },
] as const

type SectionId = (typeof sections)[number]['id']

const modes = [
  { id: 'light', label: 'Terang', icon: Sun },
  { id: 'dark', label: 'Gelap', icon: Moon },
  { id: 'system', label: 'Sistem', icon: Monitor },
] as const

const backgrounds = [
  { id: 'minimal', label: 'Minimal' },
  { id: 'gradient', label: 'Soft Gradient' },
  { id: 'pattern', label: 'Abstract Pattern' },
  { id: 'illustration', label: 'Ilustrasi' },
] as const

export default function AdminSettings({ initial = 'akun' }: { initial?: SectionId }) {
  const [active, setActive] = useState<SectionId>(initial)
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<AdminAccess | null>(null)
  const [learningNotif, setLearningNotif] = useState(() => readNotificationPrefs('admin').learning)
  const [socialNotif, setSocialNotif] = useState(() => readNotificationPrefs('admin').social)
  const [achievementNotif, setAchievementNotif] = useState(() => readNotificationPrefs('admin').achievement)
  const [browserNotif, setBrowserNotif] = useState(() => readNotificationPrefs('admin').browser)
  const [reducedMotion, setReducedMotion] = useState(false)
  const navigate = useNavigate()
  const theme = useAdminThemeStore((s) => s.theme)
  const [custom, setCustom] = useState(theme.accent)
  const setThemeMode = useAdminThemeStore((s) => s.setThemeMode)
  const setAccent = useAdminThemeStore((s) => s.setAccent)
  const setDensity = useAdminThemeStore((s) => s.setDensity)
  const setBackgroundStyle = useAdminThemeStore((s) => s.setBackgroundStyle)
  const resetTheme = useAdminThemeStore((s) => s.resetTheme)
  const showToast = useAppStore((s) => s.showToast)
  const signOut = useAppStore((s) => s.signOut)

  useEffect(() => { setActive(initial) }, [initial])
  useEffect(() => { setCustom(theme.accent) }, [theme.accent])

  useEffect(() => {
    if (!adminSupabase) return
    void adminSupabase.auth.getUser().then(async ({ data }) => {
      const currentEmail = data.user?.email ?? ''
      setEmail(currentEmail)
      setAccess(await fetchAdminAccess(currentEmail))
    })
  }, [])

  useEffect(() => {
    writeNotificationPrefs({
      learning: learningNotif,
      social: socialNotif,
      achievement: achievementNotif,
      browser: browserNotif,
    }, 'admin')
  }, [learningNotif, socialNotif, achievementNotif, browserNotif])

  const toggleBrowserNotif = async (value: boolean) => {
    if (!value) {
      setBrowserNotif(false)
      return
    }
    const permission = await requestNotificationPermission()
    if (permission === 'granted') {
      setBrowserNotif(true)
      showToast('Notifikasi browser diaktifkan', 'success')
      void showBrowserNotification({
        title: 'Notifikasi Evenlyns aktif',
        body: 'Kamu akan mendapat pengingat saat ada kemajuan belajar.',
        tag: 'notifikasi-aktif',
      })
    } else {
      setBrowserNotif(false)
      showToast('Izin notifikasi ditolak browser', 'error')
    }
  }

  const applyCustom = () => {
    if (!isHexColor(custom)) {
      showToast('Masukkan kode HEX yang valid, misalnya #4E85FD', 'error')
      return
    }
    if (Math.max(contrastRatio(custom, '#ffffff'), contrastRatio(custom, '#153382')) < 3) {
      showToast('Warna ini memiliki kontras rendah. Coba warna yang lebih gelap atau terang.', 'error')
      return
    }
    setAccent(custom)
    showToast('Warna aksen diterapkan', 'success')
  }

  const logout = async () => {
    if (adminSupabase) await adminSupabase.auth.signOut({ scope: 'global' })
    signOut()
    navigate('/admin/login', { replace: true })
  }

  return (
    <div className="space-y-5">
      <div>
        <span className="pill"><ShieldCheck size={13} /> Area Admin</span>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Pengaturan Admin</h1>
        <p className="mt-1.5 text-sm text-muted">Kelola akun admin, tampilan, notifikasi, dan akses data pengguna.</p>
      </div>

      <div className="grid gap-5 md:grid-cols-[220px_1fr]">
        <nav className="card h-fit !p-2" aria-label="Bagian pengaturan admin">
          {sections.map((section) => {
            const Icon = section.icon
            return (
              <button key={section.id} onClick={() => setActive(section.id)} className={cn('flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition-colors', active === section.id ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-accent-soft/50')}>
                <Icon size={17} /> {section.label}
              </button>
            )
          })}
        </nav>

        <div className="card min-w-0">
          {active === 'akun' && (
            <div className="space-y-4">
              <h2 className="section-title">Akun admin</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><label className="label">Email</label><input className="input" value={email} readOnly /></div>
                <div><label className="label">Peran</label><input className="input" value={access?.role ?? 'Administrator'} readOnly /></div>
              </div>
              <p className="text-xs text-muted">Akses admin ditentukan oleh email yang terdaftar di daftar admin. Akun admin terpisah dari akun peserta didik.</p>
              <div className="flex flex-wrap gap-2">
                <Link to="/admin/profile" className="btn btn-soft !text-xs"><UserCircle size={15} /> Edit profil admin</Link>
                <Link to="/admin/users" className="btn btn-outline !text-xs"><Users size={15} /> Lihat pengguna terdaftar</Link>
              </div>
              <div className="border-t border-line pt-4">
                <button onClick={() => void logout()} className="btn btn-outline !text-danger hover:!border-danger"><SignOut size={15} /> Keluar dari area admin</button>
              </div>
            </div>
          )}

          {active === 'penampilan' && (
            <div className="space-y-5">
              <div>
                <h2 className="section-title">Penampilan</h2>
                <p className="mt-1 text-sm text-muted">Mode tampilan saat ini: <strong className="text-ink">{modes.find((mode) => mode.id === theme.mode)?.label}</strong></p>
              </div>

              <div>
                <p className="label">Mode tampilan</p>
                <div className="grid grid-cols-3 gap-2">
                  {modes.map((mode) => {
                    const Icon = mode.icon
                    const selected = theme.mode === mode.id
                    return (
                      <button
                        key={mode.id}
                        onClick={() => setThemeMode(mode.id)}
                        aria-pressed={selected}
                        className={cn('flex flex-col items-center gap-2 rounded-2xl border p-3 text-xs font-bold transition-all', selected ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:border-accent/50 hover:text-accent')}
                      >
                        <Icon size={20} /> {mode.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div>
                <p className="label">Warna aksen</p>
                <div className="flex flex-wrap gap-2.5">
                  {accentPresets.map((preset) => {
                    const selected = theme.accent.toLowerCase() === preset.value.toLowerCase()
                    return (
                      <button
                        key={preset.name}
                        onClick={() => setAccent(preset.value)}
                        aria-label={`Pilih tema ${preset.name}`}
                        aria-pressed={selected}
                        className={cn('flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 transition-all', selected ? 'border-accent bg-accent-soft' : 'border-line hover:border-accent/50')}
                      >
                        <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: preset.value }}>
                          {selected && <Check size={15} className="text-white" />}
                        </span>
                        <span className="text-[10px] font-bold text-muted">{preset.name}</span>
                      </button>
                    )
                  })}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <input type="color" value={isHexColor(custom) ? custom : '#4E85FD'} onChange={(event) => setCustom(event.target.value)} className="h-11 w-14 cursor-pointer rounded-xl border border-line bg-surface p-1" aria-label="Pilih warna kustom" />
                  <input value={custom} onChange={(event) => setCustom(event.target.value)} placeholder="#4E85FD" className="input min-w-[140px] flex-1 font-mono text-sm" aria-label="Kode HEX warna aksen" />
                  <button onClick={applyCustom} className="btn btn-primary !text-xs">Apply</button>
                </div>
                <p className="mt-2 text-[11px] text-muted">Kontras teks otomatis disesuaikan agar tetap terbaca.</p>
              </div>

              <div>
                <p className="label">Gaya latar</p>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {backgrounds.map((background) => (
                    <button key={background.id} onClick={() => setBackgroundStyle(background.id)} className={cn('rounded-xl border px-2 py-2.5 text-[11px] font-bold', theme.backgroundStyle === background.id ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:border-accent/50')}>{background.label}</button>
                  ))}
                </div>
              </div>

              <div>
                <p className="label">Densitas tampilan</p>
                <div className="grid grid-cols-2 gap-2">
                  {(['comfortable', 'compact'] as const).map((density) => (
                    <button key={density} onClick={() => setDensity(density)} className={cn('rounded-xl border px-3 py-2.5 text-xs font-bold', theme.density === density ? 'border-accent bg-accent-soft text-accent' : 'border-line text-muted hover:border-accent/50')}>{density === 'comfortable' ? 'Nyaman' : 'Ringkas'}</button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-bg p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="h-8 w-8 rounded-xl bg-accent" />
                  <button className="btn btn-primary !px-3 !py-1.5 !text-[11px]">Tombol Utama</button>
                  <span className="rounded-full bg-accent-soft px-2.5 py-1 text-[10px] font-extrabold text-accent">Pratinjau tema</span>
                </div>
              </div>

              <button onClick={resetTheme} className="btn btn-outline !text-xs"><ArrowCounterClockwise size={14} /> Reset ke tema awal</button>
            </div>
          )}

          {active === 'notifikasi' && (
            <div>
              <h2 className="section-title">Notifikasi</h2>
              <div className="mt-3 divide-y divide-line">
                <Toggle checked={learningNotif} onChange={setLearningNotif} label="Pembelajaran" hint="Pengingat lesson, modul, dan kuis" />
                <Toggle checked={socialNotif} onChange={setSocialNotif} label="Sosial" hint="Pesan dan permintaan teman" />
                <Toggle checked={achievementNotif} onChange={setAchievementNotif} label="Achievement" hint="Streak, badge, dan reward" />
                <Toggle checked={browserNotif} onChange={(value) => void toggleBrowserNotif(value)} label="Notifikasi browser" hint="Tampilkan pengingat meski aplikasi tertutup" />
              </div>
              <p className="mt-3 text-xs text-muted">Preferensi ini mengikuti akun yang sedang dipakai di perangkat ini.</p>
            </div>
          )}

          {active === 'privasi' && (
            <div className="space-y-3">
              <h2 className="section-title">Privasi data</h2>
              <div className="rounded-2xl bg-bg p-4 text-sm leading-relaxed text-muted">
                Daftar pengguna hanya bisa diakses oleh email admin yang tercantum di <code className="font-mono text-xs">public.admin_emails</code>. Fungsi bawahnya berjalan dengan hak terbatas dan menolak akses dari akun biasa.
              </div>
              <div className="rounded-2xl bg-bg p-4 text-sm leading-relaxed text-muted">
                Kata sandi pengguna tidak pernah dibaca atau ditampilkan di panel admin. Data progres dilindungi Row Level Security Supabase.
              </div>
              <Link to="/admin/users" className="btn btn-outline !text-xs"><Users size={15} /> Buka daftar pengguna</Link>
            </div>
          )}

          {active === 'keamanan' && (
            <div className="space-y-3">
              <h2 className="section-title">Keamanan</h2>
              <div className="rounded-2xl bg-bg p-4 text-sm text-muted">Login admin memakai Supabase Auth. Hanya email dalam daftar admin yang diizinkan masuk ke area ini.</div>
              <div className="rounded-2xl bg-bg p-4 text-sm text-muted">
                <p className="font-bold text-ink">Daftar email admin ({access?.source === 'database' ? 'sumber database' : 'fallback lokal'})</p>
                <p className="mt-1">Sumber utama adalah tabel <code className="font-mono text-xs">public.admin_emails</code>. Semua aksi admin juga divalidasi terhadap tabel ini di server.</p>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(access?.emails ?? adminEmails).map((item) => <span key={item} className="rounded-full bg-surface px-2 py-0.5 text-xs font-bold">{item}</span>)}
                </div>
              </div>
              <button onClick={() => void logout()} className="btn btn-outline !text-xs"><SignOut size={15} /> Keluar dari perangkat ini</button>
            </div>
          )}

          {active === 'aksesibilitas' && (
            <div>
              <h2 className="section-title">Aksesibilitas</h2>
              <div className="mt-3 divide-y divide-line">
                <Toggle checked={reducedMotion} onChange={(value) => { setReducedMotion(value); document.documentElement.style.setProperty('--motion-scale', value ? '0' : '1') }} label="Kurangi animasi" hint="Meminimalkan transisi dan gerakan" />
              </div>
              <p className="mt-3 text-xs text-muted">Navigasi keyboard dan label ARIA tersedia di seluruh panel admin.</p>
            </div>
          )}

          {active === 'terhubung' && (
            <div className="space-y-3">
              <h2 className="section-title">Layanan Terhubung</h2>
              <div className="flex items-center justify-between rounded-2xl border border-line p-4">
                <div><p className="text-sm font-bold">Supabase Auth</p><p className="text-xs text-muted">{isSupabaseConfigured ? 'Terhubung sebagai backend admin' : 'Belum dikonfigurasi'}</p></div>
                <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-extrabold', isSupabaseConfigured ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning')}>{isSupabaseConfigured ? 'Aktif' : 'Nonaktif'}</span>
              </div>
              <p className="text-xs text-muted">Layanan lain dapat ditambahkan setelah kapasitas produk lebih jelas.</p>
            </div>
          )}

          {active === 'bantuan' && (
            <div className="space-y-3">
              <h2 className="section-title">Bantuan admin</h2>
              <div className="rounded-2xl bg-bg p-4 text-sm text-muted"><p className="font-bold text-ink">Dari mana daftar pengguna berasal?</p><p className="mt-1">Dari tabel <code className="font-mono text-xs">profiles</code> yang dibuat otomatis saat akun mendaftar melalui Supabase Auth.</p></div>
              <div className="rounded-2xl bg-bg p-4 text-sm text-muted"><p className="font-bold text-ink">Mengapa daftar pengguna kosong?</p><p className="mt-1">Pastikan Supabase terkonfigurasi dan migrasi <code className="font-mono text-xs">0002_admin_users.sql</code> sudah dijalankan di SQL Editor.</p></div>
              <div className="rounded-2xl bg-bg p-4 text-sm text-muted"><p className="font-bold text-ink">Bagaimana cara menambah admin?</p><p className="mt-1">Tambahkan email ke tabel <code className="font-mono text-xs">public.admin_emails</code>. Isi <code className="font-mono text-xs">VITE_ADMIN_EMAILS</code> hanya sebagai cadangan bila RPC <code className="font-mono text-xs">admin_get_access</code> belum tersedia.</p></div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
