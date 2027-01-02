import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, At, Eye, EyeSlash, Lock, Envelope, UserCircle } from '@phosphor-icons/react'
import { Check } from '@/components/CheckIcon'
import { Logo } from '@/components/Illustrations'
import { cn } from '@/lib/utils'
import { useAppStore } from '@/store/useAppStore'
import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import { isAdmin } from '@/lib/adminAuth'
import {
  loginSchema,
  registerSchema,
  forgotSchema,
  resetSchema,
  resolveLoginEmail,
  type LoginForm,
  type RegisterForm,
  type ForgotForm,
  type ResetForm,
} from '@/lib/authValidation'
import { mapGoogleError, mapLoginError, mapSignupError } from '@/lib/authErrors'
import { hydrateAfterSignIn } from '@/lib/backendSync'

function AuthLayout({ title, subtitle, tabs, children }: { title: string; subtitle: string; tabs: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="landing-light min-h-screen bg-white text-ink">
      <div className="grid min-h-screen grid-cols-1 md:grid-cols-2">
        <div className="relative hidden md:block">
          <div
            className="absolute inset-0 bg-cover"
            style={{ backgroundImage: 'url(/assets/evenlyns/landing/bg-login-panel.svg)', backgroundPosition: 'center 25%' }}
            role="img"
            aria-label="Pulau pengetahuan Evenlyns dengan maskot rusa"
          />
          <div className="relative flex h-full flex-col justify-between p-8">
            <div className="mt-auto text-center">
              <h2 className="font-display text-3xl font-extrabold text-[#153382] drop-shadow-sm">Welcome Back!</h2>
              <p className="mx-auto mt-2 max-w-xs text-sm text-[#5D7198]">Lanjutkan perjalanan belajarmu di Evenlyns.</p>
            </div>
            <p className="mt-6 text-center text-xs text-[#5D7198]">Learn Beyond Limits · Explore. Learn. Grow.</p>
          </div>
        </div>
        <div className="flex items-center justify-center px-4 py-6 sm:px-8 md:px-10">
          <div className="w-full max-w-[520px]">
            <div className="mb-5 md:hidden"><Link to="/"><Logo /></Link></div>
            <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-tight sm:text-[30px]">{title}</h1>
            <p className="mt-1.5 text-sm leading-relaxed text-muted">{subtitle}</p>
            {tabs}
            <div className="mt-4">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}

function AuthTabs({ active }: { active: 'masuk' | 'daftar' }) {
  const tab = (to: string, label: string, value: 'masuk' | 'daftar') => (
    <Link
      to={to}
      className={cn(
        'rounded-xl py-2.5 text-center text-sm font-bold transition-all',
        active === value ? 'bg-accent text-white shadow-sm' : 'text-muted hover:bg-surface hover:text-ink',
      )}
    >
      {label}
    </Link>
  )
  return (
    <div className="mt-4 grid grid-cols-2 gap-1 rounded-2xl border border-line bg-surface-2 p-1.5" role="tablist">
      {tab('/masuk', 'Masuk', 'masuk')}
      {tab('/daftar', 'Daftar', 'daftar')}
    </div>
  )
}

function Divider({ label }: { label: string }) {
  return (
    <div className="my-4 flex items-center gap-3 text-xs text-muted">
      <span className="h-px flex-1 bg-line" />
      {label}
      <span className="h-px flex-1 bg-line" />
    </div>
  )
}

function Field({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1.5 text-xs font-semibold text-danger" role="alert">{error}</p>}
    </div>
  )
}

export function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [googleError, setGoogleError] = useState('')
  const navigate = useNavigate()
  const signIn = useAppStore((s) => s.signIn)
  const showToast = useAppStore((s) => s.showToast)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) })

  const onSubmit = async (data: LoginForm) => {
    const loginEmail = resolveLoginEmail(data.email, useAppStore.getState().usernameEmails)
    if (!loginEmail) {
      const message = 'Username ini belum terhubung di perangkat ini. Masuk dengan email satu kali untuk menghubungkannya.'
      setGoogleError(message)
      showToast(message, 'error')
      return
    }
    if (isAdmin(loginEmail)) {
      const message = 'Email admin hanya bisa dipakai di area admin.'
      setGoogleError(message)
      showToast(message, 'error')
      return
    }
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email: loginEmail, password: data.password })
      if (error) {
        const message = mapLoginError(error.message)
        setGoogleError(message)
        showToast(message, 'error')
        return
      }
      await hydrateAfterSignIn()
    }
    signIn(loginEmail)
    const { user, onboarding } = useAppStore.getState()
    navigate(user && onboarding ? '/app' : '/onboarding')
  }

  const signInWithGoogle = async () => {
    if (!supabase) {
      setGoogleError('Integrasi Google belum tersedia. Masuk dengan email untuk sekarang.')
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/app' } })
    if (error) setGoogleError(mapGoogleError(error.message))
  }

  return (
    <AuthLayout
      title="Masuk ke Akun Anda"
      subtitle="Lanjutkan perjalanan belajarmu dan temukan hal baru setiap hari."
      tabs={<AuthTabs active="masuk" />}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <Field label="Email atau Username" error={errors.email?.message}>
          <div className="relative">
            <At size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-11" placeholder="nama@email.com" autoComplete="username" {...register('email')} />
          </div>
        </Field>
        <Field label="Password" error={errors.password?.message}>
          <div className="relative">
            <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-11 !pr-11" type={showPassword ? 'text' : 'password'} placeholder="Masukkan password" autoComplete="current-password" {...register('password')} />
            <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
              {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>
        <div className="flex items-center justify-between pt-1">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm text-muted">
            <input type="checkbox" className="h-4 w-4 accent-[var(--accent)]" {...register('remember')} /> Ingat saya
          </label>
          <Link to="/lupa-password" className="text-sm font-bold text-accent hover:underline">Lupa password?</Link>
        </div>
        {googleError && <p className="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger" role="alert">{googleError}</p>}
        <button className="btn btn-primary w-full py-3" disabled={isSubmitting}>Masuk <ArrowRight size={16} /></button>
      </form>
      <Divider label="atau masuk dengan" />
      <button className="btn btn-outline w-full py-3" onClick={signInWithGoogle}>
        <img src="/assets/evenlyns/landing/google-icon.png" alt="" aria-hidden="true" className="h-[18px] w-[18px] object-contain" />
        Google
      </button>
      <p className="mt-4 text-center text-sm text-muted">Belum punya akun? <Link to="/daftar" className="font-bold text-accent hover:underline">Daftar sekarang</Link></p>
    </AuthLayout>
  )
}

const REGISTER_DRAFT_KEY = 'evenlyns-register-draft'

export function Register() {
  const navigate = useNavigate()
  const signIn = useAppStore((s) => s.signIn)
  const updateProfile = useAppStore((s) => s.updateProfile)
  const rememberUsername = useAppStore((s) => s.rememberUsername)
  const showToast = useAppStore((s) => s.showToast)
  const [googleError, setGoogleError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const { register, handleSubmit, watch, formState: { errors, isSubmitting } } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: (() => {
      try { return JSON.parse(sessionStorage.getItem(REGISTER_DRAFT_KEY) ?? '{}') as Partial<RegisterForm> } catch { return {} }
    })(),
  })

  useEffect(() => {
    const subscription = watch((values) => {
      try { sessionStorage.setItem(REGISTER_DRAFT_KEY, JSON.stringify(values)) } catch { /* opsional */ }
    })
    return () => subscription.unsubscribe()
  }, [watch])

  const signUpWithGoogle = async () => {
    if (!supabase) {
      setGoogleError('Integrasi Google belum tersedia. Daftar dengan email untuk sekarang.')
      return
    }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/app' } })
    if (error) setGoogleError(mapGoogleError(error.message))
  }

  const onSubmit = async (data: RegisterForm) => {
    if (isAdmin(data.email)) {
      showToast('Email admin hanya bisa dipakai di area admin.', 'error')
      return
    }
    if (isSupabaseConfigured && supabase) {
      const { data: signUpData, error } = await supabase.auth.signUp({ email: data.email, password: data.password, options: { data: { full_name: data.name, username: data.username } } })
      if (error) {
        showToast(mapSignupError(error.message), 'error')
        return
      }
      // Supabase mengembalikan respons tanpa sesi kalau email sudah dipakai akun
      // lain (termasuk akun Google). Jangan lanjut ke onboarding agar profil
      // akun itu tidak tertimpa data pendaftaran baru.
      if (!signUpData.session) {
        await supabase.auth.signOut()
        if (signUpData.user?.email === data.email) navigate('/verifikasi-email')
        else showToast('Email ini sudah terdaftar. Masuk dengan Google atau gunakan email lain.', 'error')
        return
      }
      const { data: authData } = await supabase.auth.getUser()
      if (authData.user?.email !== data.email) {
        await supabase.auth.signOut()
        showToast('Email ini sudah terdaftar. Masuk dengan Google atau gunakan email lain.', 'error')
        return
      }
    }
    // Mulai dari akun bersih: jangan bawa nama/email/progres akun sebelumnya.
    // Onboarding sengaja belum diselesaikan di sini, supaya guard /app tetap
    // menahan user sampai 7 langkah onboarding benar-benar selesai.
    try { sessionStorage.removeItem(REGISTER_DRAFT_KEY) } catch { /* opsional */ }
    signIn(data.email)
    updateProfile({ name: data.name, username: data.username })
    rememberUsername(data.username, data.email)
    navigate('/onboarding', { state: { name: data.name } })
  }

  return (
    <AuthLayout
      title="Buat Akun Evenlyns"
      subtitle="Mulai perjalanan belajarmu yang personal bersama Evenlyns."
      tabs={<AuthTabs active="daftar" />}
    >
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
        <Field label="Nama lengkap" error={errors.name?.message}>
          <div className="relative">
            <UserCircle size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-11" placeholder="Nama kamu" autoComplete="name" {...register('name')} />
          </div>
        </Field>
        <Field label="Username" error={errors.username?.message}>
          <div className="relative">
            <At size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-11" placeholder="username_kamu" autoComplete="username" {...register('username')} />
          </div>
        </Field>
        <Field label="Email" error={errors.email?.message}>
          <div className="relative">
            <Envelope size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input !pl-11" type="email" placeholder="nama@email.com" autoComplete="email" {...register('email')} />
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" error={errors.password?.message}>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input !pl-11 !pr-11" type={showPassword ? 'text' : 'password'} placeholder="Min. 8 karakter" autoComplete="new-password" {...register('password')} />
              <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
                {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>
          <Field label="Konfirmasi password" error={errors.confirm?.message}>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input !pl-11 !pr-11" type={showConfirm ? 'text' : 'password'} placeholder="Ulangi password" autoComplete="new-password" {...register('confirm')} />
              <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}>
                {showConfirm ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </Field>
        </div>
        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-muted">
            <input type="checkbox" className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]" {...register('agree')} />
            <span>
              Saya menyetujui <Link to="/ketentuan" target="_blank" rel="noopener noreferrer" className="font-bold text-accent hover:underline">Ketentuan Layanan</Link> dan <Link to="/privasi" target="_blank" rel="noopener noreferrer" className="font-bold text-accent hover:underline">Kebijakan Privasi</Link>.
            </span>
          </label>
          {errors.agree && <p className="mt-1.5 text-xs font-semibold text-danger" role="alert">{errors.agree.message}</p>}
        </div>
        {googleError && <p className="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger" role="alert">{googleError}</p>}
        <button className="btn btn-primary w-full py-3" disabled={isSubmitting}>Buat Akun <ArrowRight size={16} /></button>
      </form>
      <Divider label="atau daftar dengan" />
      <button className="btn btn-outline w-full py-3" onClick={signUpWithGoogle}>
        <img src="/assets/evenlyns/landing/google-icon.png" alt="" aria-hidden="true" className="h-[18px] w-[18px] object-contain" />
        Google
      </button>
      <p className="mt-4 text-center text-sm text-muted">Akun baru memakai email yang dipilih di atas. Email Google harus terverifikasi.</p>
      <p className="mt-3 text-center text-sm text-muted">Sudah punya akun? <Link to="/masuk" className="font-bold text-accent hover:underline">Masuk sekarang</Link></p>
    </AuthLayout>
  )
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false)
  const showToast = useAppStore((s) => s.showToast)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ForgotForm>({ resolver: zodResolver(forgotSchema) })

  const onSubmit = async (data: ForgotForm) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(data.email, { redirectTo: window.location.origin + '/reset-password' })
      if (error) {
        showToast('Gagal mengirim instruksi. Coba lagi beberapa saat.', 'error')
        return
      }
    }
    setSent(true)
  }

  return (
    <AuthLayout title="Lupa Password?" subtitle="Kami akan mengirimkan instruksi pemulihan ke emailmu." tabs={<AuthTabs active="masuk" />}>
      {sent ? (
        <div className="card text-center">
          <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-success/15 text-success"><Check size={22} animate /></span>
          <h2 className="mt-4 font-display text-lg font-extrabold">Instruksi terkirim</h2>
          <p className="mt-2 text-sm text-muted">Jika email terdaftar, kamu akan menerima tautan pemulihan. Periksa folder spam juga, ya.</p>
          <Link to="/masuk" className="btn btn-primary mt-5">Kembali ke Masuk</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Field label="Email" error={errors.email?.message}>
            <div className="relative"><Envelope size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-10" type="email" placeholder="nama@email.com" {...register('email')} /></div>
          </Field>
          <button className="btn btn-primary w-full py-3" disabled={isSubmitting}>Kirim Instruksi <ArrowRight size={16} /></button>
          <p className="text-center text-xs text-muted">Untuk keamanan, kami tidak mengungkapkan apakah email terdaftar atau tidak.</p>
          <p className="text-center text-sm"><Link to="/masuk" className="font-bold text-accent hover:underline">← Kembali ke Masuk</Link></p>
        </form>
      )}
    </AuthLayout>
  )
}

export function ResetPassword() {
  const [checking, setChecking] = useState(true)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const navigate = useNavigate()
  const showToast = useAppStore((s) => s.showToast)
  const signOut = useAppStore((s) => s.signOut)
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ResetForm>({ resolver: zodResolver(resetSchema) })

  useEffect(() => {
    if (!supabase) {
      setError('Layanan auth belum tersedia.')
      setChecking(false)
      return
    }

    let active = true
    let settled = false
    let timer = 0

    const finish = (valid: boolean) => {
      if (!active || settled) return
      settled = true
      window.clearTimeout(timer)
      if (!valid) setError('Tautan pemulihan tidak valid atau sudah kedaluwarsa.')
      setChecking(false)
    }

    // Supabase JS sudah menukar `?code=` otomatis (detectSessionInUrl).
    // Dengarkan event-nya daripada menukar manual supaya tidak dobel.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY' || event === 'SIGNED_IN') finish(true)
    })

    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) finish(true)
      else timer = window.setTimeout(() => finish(false), 2000)
    })

    return () => {
      active = false
      window.clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [])

  const onSubmit = async (data: ResetForm) => {
    if (!supabase) return
    const { error: updateError } = await supabase.auth.updateUser({ password: data.password })
    if (updateError) {
      showToast('Gagal menyimpan password baru. Coba lagi.', 'error')
      return
    }
    await supabase.auth.signOut({ scope: 'global' })
    signOut()
    showToast('Password berhasil diperbarui. Silakan masuk lagi.', 'success')
    navigate('/masuk', { replace: true })
  }

  return (
    <AuthLayout title="Ubah Password" subtitle="Buat password baru untuk akun Evenlyns-mu" tabs={<AuthTabs active="masuk" />}>
      {checking ? (
        <p className="text-sm text-muted">Memeriksa tautan pemulihan...</p>
      ) : error ? (
        <div className="card text-center">
          <p className="text-sm font-semibold text-danger" role="alert">{error}</p>
          <Link to="/lupa-password" className="btn btn-primary mt-5">Minta tautan baru</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3" noValidate>
          <Field label="Password baru" error={errors.password?.message}>
            <div className="relative">
              <input className="input !pr-11" type={showPassword ? 'text' : 'password'} placeholder="Minimal 8 karakter" autoComplete="new-password" {...register('password')} />
              <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan password baru' : 'Tampilkan password baru'}>
                {showPassword ? <EyeSlash size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </Field>
          <Field label="Konfirmasi password" error={errors.confirm?.message}>
            <div className="relative">
              <input className="input !pr-11" type={showConfirm ? 'text' : 'password'} placeholder="Ulangi password baru" autoComplete="new-password" {...register('confirm')} />
              <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShowConfirm(!showConfirm)} aria-label={showConfirm ? 'Sembunyikan konfirmasi password' : 'Tampilkan konfirmasi password'}>
                {showConfirm ? <EyeSlash size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </Field>
          <button className="btn btn-primary w-full py-3" disabled={isSubmitting}>Simpan Password</button>
          <p className="text-center text-xs text-muted">Setelah berhasil, kamu perlu masuk lagi dengan password baru.</p>
        </form>
      )}
    </AuthLayout>
  )
}
