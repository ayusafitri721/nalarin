import { useCallback, useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { ArrowsDownUp, ClipboardText, Clock, CreditCard, ChatCircle, ArrowsClockwise, MagnifyingGlass, ShieldCheck, UserCheck, UserCircleMinus, Users, Wallet, X } from '@phosphor-icons/react'
import { CheckCircle } from '@/components/CheckIcon'
import { Pagination } from '@/components/Pagination'
import { Select } from '@/components/Select'
import { EmptyState } from '@/components/ui'
import {
  AccountStatusBadge, PaymentStatusBadge, RegistrationStatusBadge,
  accountStatusLabels, paymentStatusLabels,
} from '@/components/RegistrationBadges'
import { useAppStore } from '@/store/useAppStore'
import {
  cancelRegistration, fetchAdminRegistrationDetail, fetchAdminRegistrations,
  logRegistrationAction, resendActivation, resendPaymentInfo, updateAccountStatus,
} from '@/lib/registrationApi'
import { auditActionLabels } from '@/lib/auditLabels'
import { friendlyRegistrationError } from '@/lib/registrationErrors'
import {
  educationLevelLabel, formatDate, formatDateTime, formatRupiah,
  genderLabel, referralSourceLabel, selectionPathwayLabel,
} from '@/lib/registrationFormat'
import type {
  AccountStatus, Registration, RegistrationDetail,
} from '@/types/registration'

const PAGE_SIZE = 10

type SortKey = 'newest' | 'oldest' | 'name_asc' | 'name_desc' | 'number'

const sortOptions = [
  { value: 'newest', label: 'Terbaru' },
  { value: 'oldest', label: 'Terlama' },
  { value: 'name_asc', label: 'Nama A-Z' },
  { value: 'name_desc', label: 'Nama Z-A' },
  { value: 'number', label: 'Nomor pendaftaran' },
]

const paymentFilterOptions = [
  { value: '', label: 'Semua status pembayaran' },
  ...Object.entries(paymentStatusLabels).map(([value, label]) => ({ value, label })),
]

const localDateKey = (iso: string) => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

const toWaNumber = (phone: string) => {
  const digits = phone.replace(/[^0-9]/g, '')
  if (digits.startsWith('0')) return `62${digits.slice(1)}`
  return digits
}

async function confirmDialog(title: string, text: string, confirmText: string, danger = false): Promise<boolean> {
  const result = await Swal.fire({
    title,
    text,
    icon: danger ? 'warning' : 'question',
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Batal',
    confirmButtonColor: danger ? '#EA777D' : '#4E85FD',
    cancelButtonColor: '#5D7198',
    background: 'var(--surface)',
    color: 'var(--ink)',
  })
  return result.isConfirmed
}

async function promptNote(title: string, label: string, placeholder: string, confirmText: string): Promise<string | null> {
  const result = await Swal.fire({
    title,
    input: 'textarea',
    inputLabel: label,
    inputPlaceholder: placeholder,
    inputValidator: (value) => (value && value.trim().length > 0 ? undefined : 'Catatan wajib diisi.'),
    showCancelButton: true,
    confirmButtonText: confirmText,
    cancelButtonText: 'Batal',
    confirmButtonColor: '#4E85FD',
    cancelButtonColor: '#5D7198',
    background: 'var(--surface)',
    color: 'var(--ink)',
  })
  return result.isConfirmed ? String(result.value ?? '').trim() : null
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 py-1.5 sm:flex-row sm:justify-between sm:gap-3">
      <span className="shrink-0 text-xs text-muted">{label}</span>
      <span className="break-words text-xs font-semibold text-ink sm:max-w-[65%] sm:text-right">{value || '-'}</span>
    </div>
  )
}

function DetailSection({ title, icon, children }: { title: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-4">
      <h3 className="flex items-center gap-1.5 font-display text-sm font-extrabold">
        {icon} {title}
      </h3>
      <div className="mt-2 divide-y divide-line">{children}</div>
    </section>
  )
}

export default function AdminRegistrations() {
  const showToast = useAppStore((state) => state.showToast)
  const [registrations, setRegistrations] = useState<Registration[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [query, setQuery] = useState('')
  const [programFilter, setProgramFilter] = useState('')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [dateFilter, setDateFilter] = useState('')
  const [sort, setSort] = useState<SortKey>('newest')
  const [page, setPage] = useState(1)
  const [detail, setDetail] = useState<RegistrationDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [busyAction, setBusyAction] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const rows = await fetchAdminRegistrations()
      setRegistrations(rows)
    } catch (error) {
      setRegistrations([])
      setLoadError(friendlyRegistrationError(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])
  useEffect(() => { setPage(1) }, [query, programFilter, paymentFilter, dateFilter, sort])

  useEffect(() => {
    if (!detail) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setDetail(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [detail])

  const openDetail = useCallback(async (id: string) => {
    setDetailLoading(true)
    setDetail(null)
    try {
      const data = await fetchAdminRegistrationDetail(id)
      if (!data) {
        showToast('Detail pendaftaran tidak ditemukan.', 'error')
        return
      }
      setDetail(data)
    } catch (error) {
      showToast(friendlyRegistrationError(error), 'error')
    } finally {
      setDetailLoading(false)
    }
  }, [showToast])

  const refreshAfterAction = useCallback(async (id?: string) => {
    try {
      const rows = await fetchAdminRegistrations()
      setRegistrations(rows)
    } catch {
      // Daftar lama tetap ditampilkan; detail akan tetap dimuat ulang di bawah.
    }
    if (id) {
      try {
        const fresh = await fetchAdminRegistrationDetail(id)
        setDetail(fresh)
      } catch {
        // Biarkan detail lama tampil kalau refresh detail gagal.
      }
    }
  }, [])

  const rows = registrations ?? []

  const programOptions = useMemo(() => {
    const map = new Map<string, string>()
    for (const registration of rows) map.set(registration.programId, registration.programNameSnapshot)
    return [
      { value: '', label: 'Semua program' },
      ...Array.from(map.entries()).map(([value, label]) => ({ value, label })),
    ]
  }, [rows])

  const stats = useMemo(() => ({
    total: rows.length,
    pending: rows.filter((registration) => registration.registrationStatus === 'PENDING_PAYMENT').length,
    paid: rows.filter((registration) => registration.paymentStatus === 'PAID').length,
    expired: rows.filter((registration) => registration.registrationStatus === 'EXPIRED').length,
    active: rows.filter((registration) => registration.accountStatus === 'ACTIVE').length,
  }), [rows])

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase()
    const filtered = rows.filter((registration) => {
      const matchTerm = !term
        || registration.fullName.toLowerCase().includes(term)
        || registration.email.toLowerCase().includes(term)
        || registration.registrationNumber.toLowerCase().includes(term)
      if (!matchTerm) return false
      if (programFilter && registration.programId !== programFilter) return false
      if (paymentFilter && registration.paymentStatus !== paymentFilter) return false
      if (dateFilter && localDateKey(registration.submittedAt) !== dateFilter) return false
      return true
    })
    return [...filtered].sort((a, b) => {
      if (sort === 'oldest') return a.createdAt.localeCompare(b.createdAt)
      if (sort === 'name_asc') return a.fullName.localeCompare(b.fullName, 'id')
      if (sort === 'name_desc') return b.fullName.localeCompare(a.fullName, 'id')
      if (sort === 'number') return a.registrationNumber.localeCompare(b.registrationNumber)
      return b.createdAt.localeCompare(a.createdAt)
    })
  }, [rows, query, programFilter, paymentFilter, dateFilter, sort])

  const totalPages = Math.max(1, Math.ceil(visible.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pageRows = visible.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)
  const hasFilter = Boolean(query.trim() || programFilter || paymentFilter || dateFilter)

  const resetFilters = () => {
    setQuery('')
    setProgramFilter('')
    setPaymentFilter('')
    setDateFilter('')
    setSort('newest')
  }

  const runAction = async (key: string, action: () => Promise<void>) => {
    setBusyAction(key)
    try {
      await action()
    } catch (error) {
      showToast(friendlyRegistrationError(error), 'error')
    } finally {
      setBusyAction('')
    }
  }

  const handleResendPayment = (registration: Registration) => runAction(`payment-${registration.id}`, async () => {
    if (!(await confirmDialog('Kirim ulang info pembayaran?', `Informasi pembayaran untuk ${registration.registrationNumber} akan dikirim ulang ke siswa.`, 'Kirim ulang'))) return
    await resendPaymentInfo(registration.id)
    showToast('Permintaan kirim ulang info pembayaran tercatat. Gunakan Chat WhatsApp Siswa untuk mengirim detailnya.', 'success')
    await refreshAfterAction(registration.id)
  })

  const handleCancel = (registration: Registration) => runAction(`cancel-${registration.id}`, async () => {
    const reason = await promptNote('Batalkan pendaftaran', 'Alasan pembatalan', 'Tulis alasan pembatalan...', 'Batalkan pendaftaran')
    if (!reason) return
    await cancelRegistration(registration.id, reason)
    showToast('Pendaftaran dibatalkan.', 'success')
    await refreshAfterAction(registration.id)
  })

  const handleResendActivation = (registration: Registration) => runAction(`activation-${registration.id}`, async () => {
    if (!(await confirmDialog('Kirim ulang email aktivasi?', `Email aktivasi akan dikirim ulang ke ${registration.email}.`, 'Kirim ulang'))) return
    await resendActivation(registration.id)
    showToast('Permintaan kirim ulang email aktivasi tercatat.', 'success')
    await refreshAfterAction(registration.id)
  })

  const handleAccountStatus = (registration: Registration, status: AccountStatus) => runAction(`account-${registration.id}`, async () => {
    if (status === 'SUSPENDED') {
      const ok = await confirmDialog('Nonaktifkan akun siswa?', `Akun ${registration.fullName} akan dinonaktifkan.`, 'Nonaktifkan', true)
      if (!ok) return
    }
    await updateAccountStatus(registration.id, status)
    showToast(status === 'SUSPENDED' ? 'Akun siswa dinonaktifkan.' : 'Status akun berhasil diperbarui.', 'success')
    await refreshAfterAction(registration.id)
  })

  const handleLogAction = (registration: Registration, action: string, title: string, label: string, placeholder: string) => runAction(`${action}-${registration.id}`, async () => {
    const note = await promptNote(title, label, placeholder, 'Simpan catatan')
    if (!note) return
    await logRegistrationAction(registration.id, action, note)
    showToast('Catatan tindak lanjut tersimpan.', 'success')
    await refreshAfterAction(registration.id)
  })

  const statCards = [
    { label: 'Total Pendaftar', value: stats.total, icon: Users, tone: 'text-accent bg-accent-soft' },
    { label: 'Menunggu Pembayaran', value: stats.pending, icon: Clock, tone: 'text-warning bg-warning/15' },
    { label: 'Pembayaran Berhasil', value: stats.paid, icon: CreditCard, tone: 'text-success bg-success/15' },
    { label: 'Pendaftaran Kedaluwarsa', value: stats.expired, icon: UserCircleMinus, tone: 'text-muted bg-bg' },
    { label: 'Siswa Aktif', value: stats.active, icon: UserCheck, tone: 'text-success bg-success/15' },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="pill"><ClipboardText size={13} /> Manajemen Pendaftaran</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Pendaftaran Siswa</h1>
          <p className="mt-1.5 text-sm text-muted">Pantau pendaftar baru, status pembayaran, dan status akun siswa dari satu halaman.</p>
        </div>
        <button onClick={() => void load()} disabled={loading} className="btn btn-outline !text-xs" aria-label="Muat ulang daftar pendaftar">
          <ArrowsClockwise size={14} className={loading ? 'animate-spin' : ''} /> Muat ulang
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="card flex items-center gap-3 !p-4">
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${stat.tone}`}><Icon size={18} /></span>
              <div className="min-w-0">
                <p className="font-display text-xl font-extrabold leading-none">{loading && registrations === null ? '-' : stat.value}</p>
                <p className="mt-1 text-[11px] font-bold leading-tight text-muted">{stat.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {loadError && (
        <EmptyState
          icon={<ShieldCheck size={24} />}
          title="Data pendaftaran belum bisa diakses"
          description={loadError}
          action={<button onClick={() => void load()} className="btn btn-primary !text-xs"><ArrowsClockwise size={14} /> Coba lagi</button>}
        />
      )}

      {loading && registrations === null && (
        <div className="card animate-pulse space-y-3">
          <div className="h-4 w-40 rounded bg-bg" />
          <div className="h-10 w-full rounded-xl bg-bg" />
          <div className="h-10 w-full rounded-xl bg-bg" />
        </div>
      )}

      {!loadError && registrations !== null && rows.length === 0 && (
        <EmptyState
          icon={<ClipboardText size={24} />}
          title="Belum ada pendaftar"
          description="Pendaftaran siswa baru yang dikirim melalui halaman pendaftaran akan muncul di sini."
        />
      )}

      {!loadError && registrations !== null && rows.length > 0 && (
        <div className="card !p-0">
          <div className="flex flex-col gap-3 border-b border-line p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <MagnifyingGlass size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Cari nama, email, atau nomor pendaftaran"
                  aria-label="Cari pendaftar"
                  className="input !py-2 !pl-9 text-sm"
                />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  label="Filter program"
                  value={programFilter}
                  onChange={setProgramFilter}
                  options={programOptions}
                  className="!w-auto !py-2 text-xs sm:!w-48"
                />
                <Select
                  label="Filter status pembayaran"
                  value={paymentFilter}
                  onChange={setPaymentFilter}
                  options={paymentFilterOptions}
                  className="!w-auto !py-2 text-xs sm:!w-48"
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="flex items-center gap-2 text-xs font-bold text-muted">
                Tanggal daftar
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(event) => setDateFilter(event.target.value)}
                  className="input !w-auto !py-2 text-xs"
                  aria-label="Filter tanggal pendaftaran"
                />
              </label>
              <span className="inline-flex items-center gap-1 text-xs text-muted"><ArrowsDownUp size={13} /> Urutkan</span>
              <Select
                label="Urutkan data"
                value={sort}
                onChange={(value) => setSort(value as SortKey)}
                options={sortOptions}
                className="!w-auto !py-2 text-xs sm:!w-40"
              />
              {hasFilter && (
                <button type="button" onClick={resetFilters} className="btn btn-outline !px-3 !py-2 !text-[11px]">Reset filter</button>
              )}
            </div>
          </div>

          {visible.length === 0 ? (
            <div className="px-4 py-12 text-center text-sm text-muted">Tidak ada pendaftar yang cocok dengan pencarian atau filter ini.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1050px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-line bg-surface-2 text-[11px] font-extrabold uppercase tracking-wide text-muted">
                    <th className="px-4 py-3">Registration Number</th>
                    <th className="px-3 py-3">Student Name</th>
                    <th className="px-3 py-3">Email</th>
                    <th className="px-3 py-3">WhatsApp</th>
                    <th className="px-3 py-3">Program</th>
                    <th className="px-3 py-3">Registration Date</th>
                    <th className="px-3 py-3">Payment Status</th>
                    <th className="px-3 py-3">Account Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pageRows.map((registration) => (
                    <tr key={registration.id} className="align-middle text-xs transition-colors hover:bg-surface-2/70">
                      <td className="px-4 py-3">
                        <p className="font-mono font-extrabold text-ink">{registration.registrationNumber}</p>
                        <div className="mt-1"><RegistrationStatusBadge status={registration.registrationStatus} /></div>
                      </td>
                      <td className="px-3 py-3 font-bold text-ink">{registration.fullName}</td>
                      <td className="px-3 py-3 text-muted">{registration.email}</td>
                      <td className="px-3 py-3 text-muted">{registration.phone}</td>
                      <td className="max-w-[190px] px-3 py-3 text-muted">{registration.programNameSnapshot}</td>
                      <td className="px-3 py-3 text-muted">{formatDate(registration.submittedAt)}</td>
                      <td className="px-3 py-3"><PaymentStatusBadge status={registration.paymentStatus} /></td>
                      <td className="px-3 py-3"><AccountStatusBadge status={registration.accountStatus} /></td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => void openDetail(registration.id)}
                          className="btn btn-outline !px-3 !py-1.5 !text-[11px]"
                        >
                          <ClipboardText size={13} /> Detail
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination
            page={currentPage}
            totalPages={totalPages}
            total={visible.length}
            pageSize={PAGE_SIZE}
            onChange={setPage}
          />
        </div>
      )}

      {(detail || detailLoading) && (
        <div className="backdrop-in fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm md:items-center" onClick={() => setDetail(null)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Detail pendaftaran"
            className="modal-in card my-auto w-full max-w-4xl !p-0"
            onClick={(event) => event.stopPropagation()}
          >
            {detailLoading || !detail ? (
              <div className="grid min-h-[260px] place-items-center p-6 text-sm font-semibold text-muted">Memuat detail pendaftaran...</div>
            ) : (
              <>
                <div className="flex items-start justify-between gap-4 border-b border-line p-5">
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Detail Pendaftaran</p>
                    <h2 className="mt-1 break-all font-mono text-lg font-extrabold text-accent">{detail.registration.registrationNumber}</h2>
                    <p className="mt-1 font-display text-base font-extrabold">{detail.registration.fullName}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <RegistrationStatusBadge status={detail.registration.registrationStatus} />
                      <PaymentStatusBadge status={detail.registration.paymentStatus} />
                      <AccountStatusBadge status={detail.registration.accountStatus} />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDetail(null)}
                    aria-label="Tutup detail pendaftaran"
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-bg text-muted transition-colors hover:text-ink"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-4 p-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <DetailSection title="Student Information">
                      <InfoRow label="Nama lengkap" value={detail.registration.fullName} />
                      <InfoRow label="Email" value={detail.registration.email} />
                      <InfoRow label="Nomor WhatsApp" value={detail.registration.phone} />
                      <InfoRow label="Jenis kelamin" value={genderLabel(detail.registration.gender)} />
                      {detail.registration.dateOfBirth && <InfoRow label="Tanggal lahir" value={formatDate(detail.registration.dateOfBirth)} />}
                    </DetailSection>
                    <DetailSection title="Education Information">
                      <InfoRow label="Asal sekolah" value={detail.registration.schoolName} />
                      <InfoRow label="Jenjang pendidikan" value={educationLevelLabel(detail.registration.educationLevel, detail.registration.educationLevelOther)} />
                      <InfoRow label="Tahun kelulusan" value={String(detail.registration.graduationYear)} />
                      {detail.registration.city && <InfoRow label="Kota domisili" value={detail.registration.city} />}
                      <InfoRow label="Jurusan sekolah" value={detail.registration.schoolMajor ?? '-'} />
                    </DetailSection>
                    <DetailSection title="Program Information">
                      <InfoRow label="Program dipilih" value={detail.registration.programNameSnapshot} />
                      <InfoRow label="Harga program" value={formatRupiah(detail.registration.programPriceSnapshot)} />
                      <InfoRow label="Durasi program" value={detail.registration.programDurationSnapshot} />
                      <InfoRow label="Target universitas" value={detail.registration.targetUniversity} />
                      <InfoRow label="Target program studi (Pilihan 1)" value={detail.registration.targetStudyProgram} />
                      <InfoRow label="Target program studi (Pilihan 2)" value={detail.registration.targetStudyProgram2} />
                      <InfoRow label="Jalur seleksi" value={selectionPathwayLabel(detail.registration.selectionPathway)} />
                      <InfoRow label="Tahun seleksi" value={String(detail.registration.selectionYear)} />
                    </DetailSection>
                    <DetailSection title="Additional Information">
                      <InfoRow label="Sumber informasi" value={referralSourceLabel(detail.registration.referralSource, detail.registration.referralSourceOther)} />
                      <InfoRow label="Alasan mengikuti" value={detail.registration.motivation ?? '-'} />
                      <InfoRow label="Catatan tambahan" value={detail.registration.additionalNotes ?? '-'} />
                    </DetailSection>
                  </div>

                  <DetailSection title="Payment Information" icon={<Wallet size={14} className="text-muted" />}>
                    <InfoRow label="Status pembayaran" value={paymentStatusLabels[detail.registration.paymentStatus]} />
                    {detail.transactions.length === 0 ? (
                      <p className="py-3 text-xs text-muted">Belum ada transaksi pembayaran.</p>
                    ) : (
                      <>
                        <InfoRow label="Nomor transaksi" value={detail.transactions[0].providerTransactionId ?? detail.transactions[0].orderId} />
                        <InfoRow label="Nominal tagihan" value={formatRupiah(detail.transactions[0].amount)} />
                        <InfoRow label="Metode pembayaran" value={detail.transactions[0].paymentMethod ?? '-'} />
                        <InfoRow label="Waktu pembayaran" value={formatDateTime(detail.transactions[0].paidAt)} />
                        <InfoRow label="Status transaksi" value={paymentStatusLabels[detail.transactions[0].paymentStatus]} />
                        {detail.transactions[0].failureReason && <InfoRow label="Penyebab kegagalan" value={detail.transactions[0].failureReason} />}
                        <div className="pt-2">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-muted">Riwayat transaksi</p>
                          <div className="mt-2 space-y-1.5">
                            {detail.transactions.map((transaction) => (
                              <div key={transaction.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line px-3 py-2 text-[11px]">
                                <span className="font-mono font-bold">{transaction.orderId}</span>
                                <span>{formatRupiah(transaction.amount)}</span>
                                <PaymentStatusBadge status={transaction.paymentStatus} />
                                <span className="text-muted">{formatDateTime(transaction.createdAt)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}
                    <p className="pt-3 text-[11px] leading-relaxed text-muted">Status pembayaran hanya dapat diverifikasi melalui Payment Gateway. Admin tidak dapat mengubah status pembayaran menjadi PAID secara manual.</p>
                  </DetailSection>

                  <DetailSection title="Account Information">
                    <InfoRow label="Status akun" value={accountStatusLabels[detail.registration.accountStatus]} />
                    <InfoRow label="Tanggal pembuatan akun" value={formatDateTime(detail.registration.accountCreatedAt)} />
                    <InfoRow label="Tanggal aktivasi" value={formatDateTime(detail.registration.accountActivatedAt)} />
                  </DetailSection>

                  {detail.registration.registrationStatus === 'CANCELLED' && detail.registration.cancellationReason && (
                    <div className="rounded-2xl border border-danger/30 bg-danger/10 p-4">
                      <p className="text-xs font-extrabold text-danger">Alasan pembatalan</p>
                      <p className="mt-1 text-xs leading-relaxed text-ink">{detail.registration.cancellationReason}</p>
                    </div>
                  )}

                  <DetailSection title="Aksi Admin" icon={<ShieldCheck size={14} className="text-muted" />}>
                    <div className="flex flex-wrap gap-2 pt-3">
                      <a
                        href={`https://wa.me/${toWaNumber(detail.registration.phone)}?text=${encodeURIComponent(`Halo ${detail.registration.fullName}, saya admin Evenlyns mengenai pendaftaran ${detail.registration.registrationNumber}.`)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn-outline !px-3 !py-2 !text-[11px]"
                      >
                        <ChatCircle size={13} /> Chat WhatsApp Siswa
                      </a>
                      {detail.registration.registrationStatus === 'PENDING_PAYMENT' && (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleResendPayment(detail.registration)}
                          className="btn btn-outline !px-3 !py-2 !text-[11px]"
                        >
                          <ArrowsClockwise size={13} /> Kirim Ulang Info Pembayaran
                        </button>
                      )}
                      {(detail.registration.registrationStatus === 'PENDING_PAYMENT' || detail.registration.registrationStatus === 'EXPIRED') && (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleCancel(detail.registration)}
                          className="btn border border-danger/30 !px-3 !py-2 !text-[11px] !text-danger hover:bg-danger/10"
                        >
                          Batalkan Pendaftaran
                        </button>
                      )}
                      {(detail.registration.paymentStatus === 'PAID' || detail.registration.registrationStatus === 'COMPLETED') && (
                        <>
                          <button
                            type="button"
                            disabled={busyAction !== ''}
                            onClick={() => void handleResendActivation(detail.registration)}
                            className="btn btn-outline !px-3 !py-2 !text-[11px]"
                          >
                            <CheckCircle size={13} /> Kirim Ulang Email Aktivasi
                          </button>
                          <button
                            type="button"
                            disabled={busyAction !== ''}
                            onClick={() => void handleLogAction(detail.registration, 'ACTIVATION_ISSUE', 'Catat kendala aktivasi', 'Kendala yang dialami siswa', 'Tulis kendala aktivasi...')}
                            className="btn btn-outline !px-3 !py-2 !text-[11px]"
                          >
                            Tangani Kendala Aktivasi
                          </button>
                        </>
                      )}
                      {detail.registration.registrationStatus === 'EXPIRED' && (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleLogAction(detail.registration, 'FOLLOW_UP_EXPIRED', 'Tindak lanjuti pendaftaran kedaluwarsa', 'Catatan tindak lanjut', 'Tulis tindak lanjut pendaftaran ulang...')}
                          className="btn btn-outline !px-3 !py-2 !text-[11px]"
                        >
                          Tindak Lanjuti Daftar Ulang
                        </button>
                      )}
                      {detail.registration.paymentStatus === 'FAILED' && (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleLogAction(detail.registration, 'PAYMENT_RETRY', 'Minta siswa mencoba pembayaran lagi', 'Catatan untuk siswa', 'Tulis informasi percobaan pembayaran ulang...')}
                          className="btn btn-outline !px-3 !py-2 !text-[11px]"
                        >
                          Minta Coba Bayar Lagi
                        </button>
                      )}
                      {detail.registration.accountStatus === 'ACTIVE' ? (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleAccountStatus(detail.registration, 'SUSPENDED')}
                          className="btn border border-danger/30 !px-3 !py-2 !text-[11px] !text-danger hover:bg-danger/10"
                        >
                          Nonaktifkan Akun
                        </button>
                      ) : detail.registration.accountStatus === 'SUSPENDED' ? (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleAccountStatus(detail.registration, 'ACTIVE')}
                          className="btn btn-primary !px-3 !py-2 !text-[11px]"
                        >
                          Aktifkan Kembali
                        </button>
                      ) : (detail.registration.paymentStatus === 'PAID' || detail.registration.registrationStatus === 'COMPLETED') && (
                        <button
                          type="button"
                          disabled={busyAction !== ''}
                          onClick={() => void handleAccountStatus(detail.registration, 'ACTIVE')}
                          className="btn btn-primary !px-3 !py-2 !text-[11px]"
                        >
                          Aktifkan Akun
                        </button>
                      )}
                    </div>
                  </DetailSection>

                  <DetailSection title="Riwayat Aksi" icon={<Clock size={14} className="text-muted" />}>
                    {detail.events.length === 0 ? (
                      <p className="py-3 text-xs text-muted">Belum ada riwayat aksi.</p>
                    ) : (
                      <div className="space-y-2 pt-2">
                        {detail.events.map((event) => (
                          <div key={event.id} className="rounded-xl border border-line px-3 py-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-bold">{auditActionLabels[event.action] ?? event.action}</p>
                              <span className="text-[10px] text-muted">{formatDateTime(event.createdAt)}</span>
                            </div>
                            {event.note && <p className="mt-1 text-[11px] leading-relaxed text-muted">{event.note}</p>}
                            <p className="mt-1 text-[10px] text-muted">Oleh: {event.actorEmail}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </DetailSection>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
