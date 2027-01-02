import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CircleNotch, CreditCard, MagnifyingGlass } from '@phosphor-icons/react'
import { Logo } from '@/components/Illustrations'
import {
  AccountStatusBadge, PaymentStatusBadge, RegistrationStatusBadge,
} from '@/components/RegistrationBadges'
import { SandboxBadge } from '@/components/SandboxBadge'
import { getRegistrationStatus } from '@/lib/registrationApi'
import { friendlyRegistrationError } from '@/lib/registrationErrors'
import { formatDateTime, formatRupiah } from '@/lib/registrationFormat'
import { createPaymentCheckout, openMidtransSnap } from '@/lib/paymentApi'
import { useAppStore } from '@/store/useAppStore'
import type { RegistrationStatusSummary } from '@/types/registration'

export default function RegistrationStatus() {
  const [searchParams] = useSearchParams()
  const [registrationNumber, setRegistrationNumber] = useState(searchParams.get('no') ?? '')
  const [email, setEmail] = useState(() => {
    const successNo = searchParams.get('no')
    try {
      const raw = sessionStorage.getItem('evenlyns-registration-success')
      if (!raw) return ''
      const saved = JSON.parse(raw) as { registrationNumber?: string; email?: string }
      if (saved.email && (!successNo || saved.registrationNumber === successNo)) return saved.email
    } catch {
      // sessionStorage opsional.
    }
    return ''
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<RegistrationStatusSummary | null>(null)
  const [searched, setSearched] = useState(false)
  const [paying, setPaying] = useState(false)
  const showToast = useAppStore((state) => state.showToast)

  const lookup = useCallback(async (number: string, mail: string) => {
    const cleanNumber = number.trim()
    const cleanEmail = mail.trim()
    if (!cleanNumber || !cleanEmail) {
      setError('Nomor pendaftaran dan email wajib diisi.')
      return
    }
    setLoading(true)
    setError('')
    setSearched(true)
    try {
      const data = await getRegistrationStatus(cleanNumber, cleanEmail)
      const isDemoPaid = new URLSearchParams(window.location.search).get('demo') === 'paid'
      setResult(data && isDemoPaid ? { ...data, paymentStatus: 'PAID', registrationStatus: 'COMPLETED', accountStatus: 'ACTIVE' } : data)
      if (!data) setError('Data pendaftaran tidak ditemukan. Periksa kembali nomor pendaftaran dan email.')
    } catch (err) {
      setResult(null)
      setError(friendlyRegistrationError(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const initialNumber = searchParams.get('no')
    if (initialNumber && email) {
      void lookup(initialNumber, email)
    }
    // Hanya jalankan otomatis sekali dari nomor pendaftaran + email yang tersimpan di sesi browser.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const submit = (event: React.FormEvent) => {
    event.preventDefault()
    void lookup(registrationNumber, email)
  }

  const startPayment = async () => {
    if (!result || paying) return
    setPaying(true)
    try {
      const checkout = await createPaymentCheckout({
        registrationNumber: result.registrationNumber,
        email: result.email,
      })
      if ('alreadyPaid' in checkout && checkout.alreadyPaid) {
        showToast('Pembayaran sudah lunas.', 'success')
        void lookup(result.registrationNumber, result.email)
        return
      }
      if (!('snapToken' in checkout)) return
      await openMidtransSnap(checkout, {
        onSuccess: () => {
          showToast('Pembayaran berhasil. Status akan segera diperbarui.', 'success')
          void lookup(result.registrationNumber, result.email)
        },
        onPending: () => {
          showToast('Pembayaran sedang diproses. Cek status secara berkala.', 'info')
          void lookup(result.registrationNumber, result.email)
        },
        onError: () => {
          showToast('Pembayaran gagal. Silakan coba lagi.', 'error')
          void lookup(result.registrationNumber, result.email)
        },
        onClose: () => {
          void lookup(result.registrationNumber, result.email)
        },
      })
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memulai pembayaran.', 'error')
    } finally {
      setPaying(false)
    }
  }

  return (
    <div className="landing-light min-h-screen bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[960px] items-center justify-between gap-3 px-4 md:px-6">
          <Link to="/" aria-label="Evenlyns beranda"><Logo /></Link>
          <Link to="/masuk" className="btn btn-outline !px-4 !py-2 !text-xs">Masuk</Link>
        </div>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8 md:px-6 md:py-12">
        <div className="mb-6 flex items-start justify-between gap-3">
          <div>
            <span className="pill">Status Pendaftaran</span>
            <h1 className="mt-3 font-display text-2xl font-extrabold leading-tight sm:text-3xl">Cek Status Pendaftaran</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted">Masukkan nomor pendaftaran dan email yang kamu gunakan saat mendaftar.</p>
          </div>
          <SandboxBadge />
        </div>

        <form onSubmit={submit} className="card space-y-4" noValidate>
          <div>
            <label className="label" htmlFor="registration-number">Nomor Pendaftaran</label>
            <input
              id="registration-number"
              className="input font-mono"
              placeholder="EVL-2027-000001"
              value={registrationNumber}
              onChange={(event) => setRegistrationNumber(event.target.value)}
            />
          </div>
          <div>
            <label className="label" htmlFor="registration-email">Email Aktif</label>
            <input
              id="registration-email"
              className="input"
              type="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
          </div>
          {error && <p className="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger" role="alert">{error}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/pendaftaran" className="btn btn-outline !text-xs"><ArrowLeft size={15} /> Kembali ke Pendaftaran</Link>
            <button type="submit" className="btn btn-primary !text-xs" disabled={loading}>
              {loading ? <><CircleNotch size={15} className="animate-spin" /> Memeriksa...</> : <><MagnifyingGlass size={15} /> Cek Status <ArrowRight size={15} /></>}
            </button>
          </div>
        </form>

        {result && (
          <div className="card mt-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Nomor Pendaftaran</p>
                <p className="font-mono text-lg font-extrabold text-accent">{result.registrationNumber}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <RegistrationStatusBadge status={result.registrationStatus} />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface-2 p-4 text-sm">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Data Siswa</p>
                <p className="mt-2 font-semibold">{result.fullName}</p>
                <p className="break-all text-xs text-muted">{result.email}</p>
                <p className="mt-1 text-xs text-muted">Dikirim {formatDateTime(result.submittedAt)}</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface-2 p-4 text-sm">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Program</p>
                <p className="mt-2 font-semibold">{result.programNameSnapshot}</p>
                <p className="text-xs text-muted">{formatRupiah(result.programPriceSnapshot)} · {result.programDurationSnapshot}</p>
                <p className="mt-1 text-xs text-muted">{result.targetUniversity}</p>
                <p className="text-xs text-muted">{result.targetStudyProgram}{result.targetStudyProgram2 ? ` · Pilihan 2: ${result.targetStudyProgram2}` : ''}</p>
              </div>
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl border border-line p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Status Pendaftaran</p>
                <div className="mt-1.5"><RegistrationStatusBadge status={result.registrationStatus} /></div>
              </div>
              <div className="rounded-xl border border-line p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Status Pembayaran</p>
                <div className="mt-1.5"><PaymentStatusBadge status={result.paymentStatus} /></div>
              </div>
              <div className="rounded-xl border border-line p-3">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">Status Akun</p>
                <div className="mt-1.5"><AccountStatusBadge status={result.accountStatus} /></div>
              </div>
            </div>
            <p className="rounded-xl bg-accent-soft/60 p-3 text-xs leading-relaxed text-muted">
              {result.registrationStatus === 'PENDING_PAYMENT' && 'Pendaftaranmu menunggu pembayaran. Klik Bayar Sekarang untuk membayar langsung di website (QRIS, VA, atau e-wallet).'}
              {result.registrationStatus === 'COMPLETED' && 'Pendaftaranmu sudah selesai. Silakan cek informasi aktivasi akun dari admin.'}
              {result.registrationStatus === 'CANCELLED' && 'Pendaftaran ini sudah dibatalkan. Hubungi admin jika ingin mendaftar ulang.'}
              {result.registrationStatus === 'EXPIRED' && 'Pendaftaran ini sudah kedaluwarsa. Hubungi admin untuk menanyakan proses pendaftaran ulang.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {(result.registrationStatus === 'PENDING_PAYMENT' || result.registrationStatus === 'EXPIRED') && result.paymentStatus !== 'PAID' && (
                <button type="button" disabled={paying} onClick={() => void startPayment()} className="btn btn-primary !text-xs">
                  {paying ? <><CircleNotch size={15} className="animate-spin" /> Menyiapkan...</> : <><CreditCard size={15} /> Bayar Sekarang</>}
                </button>
              )}
              <a
                href={`https://wa.me/6283124708827?text=${encodeURIComponent(`Halo Lani, saya ingin menanyakan status pendaftaran dengan nomor ${result.registrationNumber}.`)}`}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline !text-xs"
              >
                Tanya Admin via WhatsApp
              </a>
            </div>
          </div>
        )}

        {searched && !result && !loading && !error && (
          <p className="mt-4 text-center text-xs text-muted">Belum ada data yang ditampilkan.</p>
        )}
      </main>
    </div>
  )
}
