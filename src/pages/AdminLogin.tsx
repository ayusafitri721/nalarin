import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Eye, EyeSlash, Lock, Envelope, ShieldCheck } from '@phosphor-icons/react'
import { Logo } from '@/components/Illustrations'
import { adminSupabase, isSupabaseConfigured } from '@/lib/supabase'
import { fetchAdminAccess } from '@/lib/adminAccess'

export default function AdminLogin() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!adminSupabase) return
    let active = true
    void adminSupabase.auth.getUser().then(async ({ data }) => {
      const access = await fetchAdminAccess(data.user?.email ?? null)
      if (active && access.isAdmin) navigate('/admin', { replace: true })
    })
    return () => { active = false }
  }, [navigate])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setError('')
    if (!adminSupabase) {
      setError('Supabase belum dikonfigurasi. Isi .env.local dulu.')
      return
    }
    setLoading(true)
    const { error: authError } = await adminSupabase.auth.signInWithPassword({ email: email.trim(), password })
    if (!authError) {
      const access = await fetchAdminAccess(email.trim())
      if (access.isAdmin) {
        setLoading(false)
        navigate('/admin', { replace: true })
        return
      }
      await adminSupabase.auth.signOut({ scope: 'global' })
    }
    setLoading(false)
    setError('Email atau password salah.')
  }

  return (
    <div className="landing-light grid min-h-screen place-items-center bg-bg px-4">
      <div className="w-full max-w-md">
        <div className="mb-6 flex items-center gap-3">
          <Logo />
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-extrabold text-accent">
            <ShieldCheck size={14} /> Admin
          </span>
        </div>
        <form onSubmit={submit} className="card space-y-4 !p-6" noValidate>
          <div>
            <span className="pill"><ShieldCheck size={13} /> Area terpisah</span>
            <h1 className="mt-3 font-display text-2xl font-extrabold">Masuk Admin Evenlyns</h1>
            <p className="mt-1.5 text-sm text-muted">Gunakan akun yang terdaftar sebagai admin. Akun user biasa tidak bisa masuk ke sini.</p>
          </div>
          <div>
            <label className="label">Email admin</label>
            <div className="relative">
              <Envelope size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input !pl-11" type="email" placeholder="admin@evenlyns.id" value={email} onChange={(event) => setEmail(event.target.value)} autoComplete="username" />
            </div>
          </div>
          <div>
            <label className="label">Password</label>
            <div className="relative">
              <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
              <input className="input !pl-11 !pr-11" type={showPassword ? 'text' : 'password'} placeholder="Password akun" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" />
              <button type="button" className="absolute right-4 top-1/2 -translate-y-1/2 text-muted hover:text-ink" onClick={() => setShowPassword(!showPassword)} aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}>
                {showPassword ? <EyeSlash size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>
          {error && <p className="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger" role="alert">{error}</p>}
          {!isSupabaseConfigured && <p className="text-xs font-semibold text-warning">Supabase belum dikonfigurasi.</p>}
          <button className="btn btn-primary w-full py-3" disabled={loading}>
            {loading ? 'Memeriksa...' : 'Masuk Admin'} <ArrowRight size={16} />
          </button>
          <Link to="/masuk" className="block text-center text-xs font-bold text-muted hover:text-accent">Kembali ke login user</Link>
        </form>
      </div>
    </div>
  )
}
