import { useMemo } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import Swal from 'sweetalert2'
import { ArrowRight, CheckCircle, Copy, CreditCard, FileMagnifyingGlass, ChatCircle } from '@phosphor-icons/react'
import { Logo } from '@/components/Illustrations'
import {
  AccountStatusBadge, PaymentStatusBadge, RegistrationStatusBadge,
} from '@/components/RegistrationBadges'
import { useAppStore } from '@/store/useAppStore'
import { formatRupiah } from '@/lib/registrationFormat'
import type { Registration } from '@/types/registration'

const waAdminLink = (message: string) => `https://wa.me/6283124708827?text=${encodeURIComponent(message)}`

export default function RegistrationSuccess() {
  const location = useLocation()
  const navigate = useNavigate()
  const showToast = useAppStore((state) => state.showToast)

  const registration = useMemo<Registration | null>(() => {
    const state = location.state as { registration?: Registration } | null
    if (state?.registration) return state.registration
    try {
      const raw = sessionStorage.getItem('evenlyns-registration-success')
      if (!raw) return null
      return JSON.parse(raw) as Registration
    } catch {
      return null
    }
  }, [location.state])

  const copyNumber = async () => {
    if (!registration) return
    try {
      await navigator.clipboard.writeText(registration.registrationNumber)
      showToast('Nomor pendaftaran disalin.', 'success')
    } catch {
      showToast('Gagal menyalin nomor. Salin secara manual.', 'error')
    }
  }

  const continuePayment = async () => {
    if (!registration) return
    const result = await Swal.fire({
      title: 'Lanjutkan Pembayaran',
      html: `<p style="font-size:13px;line-height:1.6">Integrasi payment gateway akan tersedia pada tahap berikutnya. Untuk sementara, admin akan mengirim informasi pembayaran melalui WhatsApp. Simpan nomor pendaftaran <strong>${registration.registrationNumber}</strong>.</p>`,
      icon: 'info',
      showCancelButton: true,
      confirmButtonText: 'Chat Admin via WhatsApp',
      cancelButtonText: 'Tutup',
      confirmButtonColor: '#4E85FD',
      cancelButtonColor: '#5D7198',
      background: 'var(--surface)',
      color: 'var(--ink)',
    })
    if (result.isConfirmed) {
      window.open(
        waAdminLink(`Halo Lani, saya sudah mendaftar dengan nomor ${registration.registrationNumber} atas nama ${registration.fullName}. Saya ingin melanjutkan pembayaran.`),
        '_blank',
        'noopener,noreferrer',
      )
    }
  }

  if (!registration) {
    return (
      <div className="landing-light min-h-screen bg-bg text-ink">
        <header className="border-b border-line bg-surface">
          <div className="mx-auto flex h-16 max-w-[960px] items-center px-4 md:px-6">
            <Link to="/" aria-label="Evenlyns beranda"><Logo /></Link>
          </div>
        </header>
        <main className="mx-auto max-w-xl px-4 py-16">
          <div className="card text-center">
            <FileMagnifyingGlass size={36} className="mx-auto text-accent" />
            <h1 className="mt-4 font-display text-xl font-extrabold">Data konfirmasi tidak ditemukan</h1>
            <p className="mt-2 text-sm text-muted">Kalau kamu sudah mengirim pendaftaran, cek statusnya memakai nomor pendaftaran dan email yang didaftarkan.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button type="button" onClick={() => navigate('/pendaftaran/status')} className="btn btn-primary !text-xs">Cek Status Pendaftaran</button>
              <Link to="/" className="btn btn-outline !text-xs">Kembali ke Beranda</Link>
            </div>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="landing-light min-h-screen bg-bg text-ink">
      <header className="border-b border-line bg-surface">
        <div className="mx-auto flex h-16 max-w-[960px] items-center justify-between gap-3 px-4 md:px-6">
          <Link to="/" aria-label="Evenlyns beranda"><Logo /></Link>
          <Link to="/masuk" className="btn btn-outline !px-4 !py-2 !text-xs">Masuk</Link>
        </div>
      </header>

      <main className="mx-auto max-w-3xl px-4 py-8 md:px-6 md:py-12">
        <div className="card overflow-hidden !p-0">
          <div className="relative overflow-hidden bg-gradient-to-br from-[#153382] via-[#1E4AA5] to-[#4E85FD] px-5 py-8 text-center text-white md:px-8">
            <img
              src="/assets/evenlyns/landing/registration-success-banner.svg"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            />
            <div className="relative">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-white/15 text-white">
                <CheckCircle size={34} />
              </span>
              <h1 className="mt-4 font-display text-2xl font-extrabold md:text-3xl">Pendaftaran Berhasil</h1>
              <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/85">
                Terima kasih telah mendaftar di Evenlyns! Data pendaftaran kamu berhasil diterima. Silakan lanjutkan ke proses pembayaran untuk menyelesaikan pendaftaran.
              </p>
            </div>
          </div>

          <div className="space-y-6 p-5 md:p-7">
            <div className="rounded-2xl border border-accent/30 bg-accent-soft/50 p-4 text-center">
              <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Nomor Pendaftaran</p>
              <div className="mt-1 flex flex-wrap items-center justify-center gap-2">
                <p className="font-mono text-xl font-extrabold tracking-wide text-accent sm:text-2xl">{registration.registrationNumber}</p>
                <button type="button" onClick={() => void copyNumber()} className="grid h-8 w-8 place-items-center rounded-lg bg-surface text-accent shadow-card transition-colors hover:bg-white" aria-label="Salin nomor pendaftaran" title="Salin nomor pendaftaran">
                  <Copy size={15} />
                </button>
              </div>
              <p className="mt-1 text-[11px] text-muted">Simpan nomor ini untuk mengecek status pendaftaran.</p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-line bg-surface p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Data Pendaftar</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div><dt className="text-xs text-muted">Nama siswa</dt><dd className="font-semibold">{registration.fullName}</dd></div>
                  <div><dt className="text-xs text-muted">Email</dt><dd className="break-all font-semibold">{registration.email}</dd></div>
                  <div><dt className="text-xs text-muted">WhatsApp</dt><dd className="font-semibold">{registration.phone}</dd></div>
                </dl>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-4">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Program</p>
                <dl className="mt-3 space-y-2 text-sm">
                  <div><dt className="text-xs text-muted">Program dipilih</dt><dd className="font-semibold">{registration.programNameSnapshot}</dd></div>
                  <div><dt className="text-xs text-muted">Harga program</dt><dd className="font-semibold text-accent">{formatRupiah(registration.programPriceSnapshot)}</dd></div>
                  <div><dt className="text-xs text-muted">Target</dt><dd className="font-semibold">{registration.targetUniversity}</dd><dd className="text-xs text-muted">{registration.targetStudyProgram}</dd></div>
                </dl>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <RegistrationStatusBadge status={registration.registrationStatus} />
              <PaymentStatusBadge status={registration.paymentStatus} />
              <AccountStatusBadge status={registration.accountStatus} />
            </div>

            <div className="rounded-2xl border border-line bg-surface-2 p-4">
              <h2 className="font-display text-sm font-extrabold">Langkah berikutnya</h2>
              <ol className="mt-2 space-y-1.5 text-xs leading-relaxed text-muted">
                <li>1. Simpan nomor pendaftaran <strong className="text-ink">{registration.registrationNumber}</strong>.</li>
                <li>2. Tunggu informasi pembayaran dari admin melalui WhatsApp.</li>
                <li>3. Cek status pendaftaran secara berkala memakai nomor pendaftaran dan email.</li>
                <li>4. Setelah pembayaran terverifikasi, akun belajar akan diaktifkan sesuai jadwal.</li>
              </ol>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              <Link
                to={`/pendaftaran/status?no=${encodeURIComponent(registration.registrationNumber)}`}
                className="btn btn-primary !text-xs"
              >
                Lihat Status Pendaftaran <ArrowRight size={15} />
              </Link>
              <button type="button" onClick={() => void continuePayment()} className="btn btn-outline !text-xs">
                <CreditCard size={15} /> Lanjutkan Pembayaran
              </button>
              <a href={waAdminLink(`Halo Lani, saya sudah mendaftar dengan nomor ${registration.registrationNumber} atas nama ${registration.fullName}.`)} target="_blank" rel="noreferrer" className="btn btn-outline !text-xs">
                <ChatCircle size={15} /> Chat Admin
              </a>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
