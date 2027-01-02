import { useCallback, useEffect, useMemo, useState } from 'react'
import Swal from 'sweetalert2'
import { Clock, Stack, Pencil, Plus, Power, ArrowsClockwise, FloppyDisk, Users, Wallet, X } from '@phosphor-icons/react'
import { ProgressBar } from '@/components/ui'
import { Select } from '@/components/Select'
import { StatusBadge } from '@/components/RegistrationBadges'
import { useAppStore } from '@/store/useAppStore'
import { fetchAdminPrograms, saveAdminProgram, setAdminProgramStatus } from '@/lib/registrationApi'
import { friendlyRegistrationError } from '@/lib/registrationErrors'
import { formatRupiah } from '@/lib/registrationFormat'
import type { Program, ProgramSaveInput, ProgramStatus } from '@/types/registration'

interface ProgramFormState {
  id?: string
  name: string
  description: string
  price: string
  duration: string
  benefits: string
  quota: string
  status: ProgramStatus
}

const emptyForm: ProgramFormState = {
  name: '',
  description: '',
  price: '',
  duration: '',
  benefits: '',
  quota: '100',
  status: 'ACTIVE',
}

function formFromProgram(program: Program): ProgramFormState {
  return {
    id: program.id,
    name: program.name,
    description: program.description,
    price: String(program.price),
    duration: program.duration,
    benefits: program.benefits.join('\n'),
    quota: String(program.quota),
    status: program.status,
  }
}

async function confirmToggle(program: Program, nextStatus: ProgramStatus): Promise<boolean> {
  const result = await Swal.fire({
    title: nextStatus === 'ACTIVE' ? 'Aktifkan program?' : 'Nonaktifkan program?',
    text: nextStatus === 'ACTIVE'
      ? `Program ${program.name} akan muncul lagi di formulir pendaftaran.`
      : `Program ${program.name} tidak akan bisa dipilih di formulir pendaftaran.`,
    icon: 'warning',
    showCancelButton: true,
    confirmButtonText: nextStatus === 'ACTIVE' ? 'Aktifkan' : 'Nonaktifkan',
    cancelButtonText: 'Batal',
    confirmButtonColor: nextStatus === 'ACTIVE' ? '#4E85FD' : '#EA777D',
    cancelButtonColor: '#5D7198',
    background: 'var(--surface)',
    color: 'var(--ink)',
  })
  return result.isConfirmed
}

export default function AdminPrograms() {
  const showToast = useAppStore((state) => state.showToast)
  const [programs, setPrograms] = useState<Program[] | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState<ProgramFormState>(emptyForm)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')
  const [togglingId, setTogglingId] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      setPrograms(await fetchAdminPrograms())
    } catch (error) {
      setPrograms([])
      setLoadError(friendlyRegistrationError(error))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  const stats = useMemo(() => {
    const rows = programs ?? []
    return {
      total: rows.length,
      active: rows.filter((program) => program.status === 'ACTIVE').length,
      inactive: rows.filter((program) => program.status === 'INACTIVE').length,
      registered: rows.reduce((sum, program) => sum + program.registeredCount, 0),
    }
  }, [programs])

  const openCreate = () => {
    setForm(emptyForm)
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (program: Program) => {
    setForm(formFromProgram(program))
    setFormError('')
    setFormOpen(true)
  }

  const closeForm = () => {
    if (saving) return
    setFormOpen(false)
    setFormError('')
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setFormError('')
    const price = Number(form.price)
    const quota = Number(form.quota)
    if (form.name.trim().length < 2) {
      setFormError('Nama program minimal 2 karakter.')
      return
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Harga program tidak valid.')
      return
    }
    if (!Number.isFinite(quota) || quota < 1) {
      setFormError('Kuota program minimal 1.')
      return
    }
    if (!form.duration.trim()) {
      setFormError('Durasi program wajib diisi.')
      return
    }
    const input: ProgramSaveInput = {
      id: form.id,
      name: form.name.trim(),
      description: form.description.trim(),
      price: Math.round(price),
      duration: form.duration.trim(),
      benefits: form.benefits.split('\n').map((line) => line.trim()).filter(Boolean),
      quota: Math.round(quota),
      status: form.status,
    }
    setSaving(true)
    try {
      await saveAdminProgram(input)
      showToast(form.id ? 'Program berhasil diperbarui.' : 'Program baru berhasil ditambahkan.', 'success')
      setFormOpen(false)
      await load()
    } catch (error) {
      setFormError(friendlyRegistrationError(error))
    } finally {
      setSaving(false)
    }
  }

  const toggleStatus = async (program: Program) => {
    const nextStatus: ProgramStatus = program.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE'
    if (!(await confirmToggle(program, nextStatus))) return
    setTogglingId(program.id)
    try {
      await setAdminProgramStatus(program.id, nextStatus)
      showToast(nextStatus === 'ACTIVE' ? 'Program diaktifkan.' : 'Program dinonaktifkan.', 'success')
      await load()
    } catch (error) {
      showToast(friendlyRegistrationError(error), 'error')
    } finally {
      setTogglingId('')
    }
  }

  const statCards = [
    { label: 'Total program', value: stats.total, icon: Stack },
    { label: 'Program aktif', value: stats.active, icon: Power },
    { label: 'Program nonaktif', value: stats.inactive, icon: X },
    { label: 'Total pendaftar aktif', value: stats.registered, icon: Users },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="pill"><Stack size={13} /> Manajemen Program</span>
          <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Program Belajar</h1>
          <p className="mt-1.5 text-sm text-muted">Atur program, harga, kuota, benefit, dan status aktif. Formulir pendaftaran membaca data langsung dari daftar ini.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={() => void load()} disabled={loading} className="btn btn-outline !text-xs" aria-label="Muat ulang program">
            <ArrowsClockwise size={14} className={loading ? 'animate-spin' : ''} /> Muat ulang
          </button>
          <button onClick={openCreate} className="btn btn-primary !text-xs"><Plus size={14} /> Tambah Program</button>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="card flex items-center gap-3 !p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-soft text-accent"><Icon size={18} /></span>
              <div>
                <p className="font-display text-lg font-extrabold leading-none">{programs === null ? '-' : stat.value}</p>
                <p className="mt-1 text-[11px] font-bold text-muted">{stat.label}</p>
              </div>
            </div>
          )
        })}
      </div>

      {formOpen && (
        <form onSubmit={submit} className="card space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="section-title">{form.id ? 'Edit Program' : 'Tambah Program'}</h2>
              <p className="mt-1 text-xs text-muted">Perubahan harga tidak mengubah tagihan pendaftaran yang sudah dibuat sebelumnya.</p>
            </div>
            <button type="button" onClick={closeForm} className="grid h-9 w-9 place-items-center rounded-full bg-bg text-muted hover:text-ink" aria-label="Tutup formulir program">
              <X size={17} />
            </button>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label">Nama Program <span className="text-danger">*</span></label>
              <input className="input" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Nama program" />
            </div>
            <div className="md:col-span-2">
              <label className="label">Deskripsi</label>
              <textarea className="input min-h-20" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} placeholder="Deskripsi singkat program" />
            </div>
            <div>
              <label className="label">Harga (Rp) <span className="text-danger">*</span></label>
              <input className="input" type="number" min={0} value={form.price} onChange={(event) => setForm({ ...form, price: event.target.value })} placeholder="55000" />
            </div>
            <div>
              <label className="label">Durasi <span className="text-danger">*</span></label>
              <input className="input" value={form.duration} onChange={(event) => setForm({ ...form, duration: event.target.value })} placeholder="Contoh: Sampai seleksi mandiri" />
            </div>
            <div>
              <label className="label">Kuota <span className="text-danger">*</span></label>
              <input className="input" type="number" min={1} value={form.quota} onChange={(event) => setForm({ ...form, quota: event.target.value })} />
            </div>
            <div>
              <label className="label">Status</label>
              <Select
                label="Status program"
                value={form.status}
                onChange={(value) => setForm({ ...form, status: value as ProgramStatus })}
                options={[
                  { value: 'ACTIVE', label: 'Aktif' },
                  { value: 'INACTIVE', label: 'Nonaktif' },
                ]}
              />
            </div>
            <div className="md:col-span-2">
              <label className="label">Benefit <span className="text-muted">(satu benefit per baris)</span></label>
              <textarea className="input min-h-28" value={form.benefits} onChange={(event) => setForm({ ...form, benefits: event.target.value })} placeholder={'Latihan soal berbasis website setiap hari\nTry out mingguan berdasarkan soal asli tahun lalu\nKelas Zoom 3 kali seminggu'} />
            </div>
          </div>
          {formError && <p className="rounded-xl bg-danger/10 p-3 text-xs font-semibold text-danger" role="alert">{formError}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={saving} className="btn btn-primary !text-xs"><FloppyDisk size={14} /> {saving ? 'Menyimpan...' : 'Simpan Program'}</button>
            <button type="button" onClick={closeForm} disabled={saving} className="btn btn-outline !text-xs">Batal</button>
          </div>
        </form>
      )}

      {loadError && (
        <div className="card text-sm text-danger" role="alert">
          {loadError}
          <button onClick={() => void load()} className="btn btn-outline ml-3 !px-3 !py-1.5 !text-[11px]">Coba lagi</button>
        </div>
      )}

      {loading && programs === null && (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((slot) => (
            <div key={slot} className="card animate-pulse space-y-3">
              <div className="h-4 w-1/2 rounded bg-bg" />
              <div className="h-3 w-full rounded bg-bg" />
              <div className="h-3 w-4/5 rounded bg-bg" />
              <div className="h-8 w-24 rounded bg-bg" />
            </div>
          ))}
        </div>
      )}

      {!loadError && programs !== null && programs.length === 0 && (
        <div className="card text-center">
          <Stack size={28} className="mx-auto text-accent" />
          <p className="mt-3 font-display text-base font-extrabold">Belum ada program</p>
          <p className="mt-1 text-xs text-muted">Tambahkan program pertama supaya pendaftaran bisa dibuka.</p>
          <button onClick={openCreate} className="btn btn-primary mt-4 !text-xs"><Plus size={14} /> Tambah Program</button>
        </div>
      )}

      {!loadError && programs !== null && programs.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {programs.map((program) => {
            const percent = program.quota > 0 ? Math.min(100, (program.registeredCount / program.quota) * 100) : 100
            return (
              <article key={program.id} className="card flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-extrabold leading-snug">{program.name}</h2>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted">{program.description || 'Tanpa deskripsi.'}</p>
                  </div>
                  <StatusBadge tone={program.status === 'ACTIVE' ? 'success' : 'muted'}>
                    {program.status === 'ACTIVE' ? 'Aktif' : 'Nonaktif'}
                  </StatusBadge>
                </div>

                <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-bold">
                  <span className="inline-flex items-center gap-1.5 text-accent"><Wallet size={13} /> {formatRupiah(program.price)}</span>
                  <span className="inline-flex items-center gap-1.5 text-muted"><Clock size={13} /> {program.duration}</span>
                  <span className="inline-flex items-center gap-1.5 text-muted"><Users size={13} /> {program.registeredCount} pendaftar</span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] text-muted">
                    <span>Kuota terisi</span>
                    <span className="font-bold text-ink">{program.registeredCount} / {program.quota}</span>
                  </div>
                  <ProgressBar value={percent} className="mt-1.5" tone={percent >= 100 ? 'var(--danger)' : undefined} />
                  <p className="mt-1 text-[11px] text-muted">
                    {program.quotaRemaining > 0 ? `Sisa kuota: ${program.quotaRemaining}` : 'Kuota penuh'}
                  </p>
                </div>

                {program.benefits.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {program.benefits.map((benefit) => (
                      <span key={benefit} className="pill !py-1 !text-[10px]">{benefit}</span>
                    ))}
                  </div>
                )}

                <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-3">
                  <button type="button" onClick={() => openEdit(program)} className="btn btn-outline !px-3 !py-2 !text-[11px]">
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    disabled={togglingId === program.id}
                    onClick={() => void toggleStatus(program)}
                    className={`btn !px-3 !py-2 !text-[11px] ${program.status === 'ACTIVE' ? 'border border-danger/30 !text-danger hover:bg-danger/10' : 'btn-primary'}`}
                  >
                    <Power size={13} /> {program.status === 'ACTIVE' ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
