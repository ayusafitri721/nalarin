import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowsClockwise, Clock, Download, FileXls, MagnifyingGlass, ShieldCheck, X } from '@phosphor-icons/react'
import { EmptyState } from '@/components/ui'
import { Select } from '@/components/Select'
import { fetchAdminAuditLogs, fetchAllAdminAuditLogs, type AdminAuditRow } from '@/lib/adminAudit'
import { auditActionLabels, auditActionOptions, auditEntityLabels, auditEntityOptions } from '@/lib/auditLabels'
import { paymentStatusLabels } from '@/components/RegistrationBadges'
import { formatDateTime, rupiahFormatter } from '@/lib/registrationFormat'
import { useAppStore } from '@/store/useAppStore'

const PAGE_SIZE = 25
const DAY_MS = 86400000

const datePartFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const dateLabelFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const periodOptions = [
  { value: 'today', label: 'Hari ini saja' },
  { value: 'yesterday_today', label: 'Kemarin s.d. hari ini' },
  { value: 'last_7', label: '7 hari terakhir' },
  { value: 'this_month', label: 'Bulan ini' },
  { value: 'range', label: 'Rentang tanggal (pilih dari/sampai)' },
  { value: 'all', label: 'Semua waktu' },
]

const formatOptions = [
  { value: 'xlsx', label: 'Excel (.xlsx)' },
  { value: 'csv', label: 'CSV (.csv)' },
]

const sheetModes = [
  { value: 'daily', label: 'Per tanggal (satu sheet per hari)' },
  { value: 'single', label: 'Satu sheet gabungan' },
]

const scopeOptions = [
  { value: 'all', label: 'Semua hasil filter' },
  { value: 'page', label: 'Halaman ini saja' },
]

const entityTone: Record<string, string> = {
  program: 'bg-accent-soft text-accent',
  payment_transaction: 'bg-warning/15 text-warning',
  registration: 'bg-success/15 text-success',
}

type DateRange = { from: string | null; to: string | null; label: string }

function dayPart(ms: number): string {
  return datePartFormat.format(new Date(ms))
}

function startOfDayIso(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00+07:00`)).toISOString()
}

function endOfDayExclusiveIso(day: string): string {
  return new Date(Date.parse(`${day}T00:00:00+07:00`) + DAY_MS).toISOString()
}

function labelForDay(day: string): string {
  return dateLabelFormat.format(new Date(`${day}T00:00:00+07:00`))
}

function fileRangeTagFor(period: string, from: string, to: string): string {
  if (period === 'range' && from && to && from <= to) {
    return `${from.replace(/-/g, '')}-${to.replace(/-/g, '')}`
  }
  return period
}

function buildDateRange(period: string, customFrom: string, customTo: string): DateRange {
  const today = dayPart(Date.now())
  if (period === 'today') {
    return { from: startOfDayIso(today), to: endOfDayExclusiveIso(today), label: `Hari ini, ${labelForDay(today)}` }
  }
  if (period === 'yesterday_today') {
    const yesterday = dayPart(Date.parse(`${today}T00:00:00+07:00`) - DAY_MS)
    return {
      from: startOfDayIso(yesterday),
      to: endOfDayExclusiveIso(today),
      label: `${labelForDay(yesterday)} - ${labelForDay(today)}`,
    }
  }
  if (period === 'last_7') {
    const start = dayPart(Date.parse(`${today}T00:00:00+07:00`) - 6 * DAY_MS)
    return {
      from: startOfDayIso(start),
      to: endOfDayExclusiveIso(today),
      label: `${labelForDay(start)} - ${labelForDay(today)}`,
    }
  }
  if (period === 'this_month') {
    const first = `${today.slice(0, 7)}-01`
    return {
      from: startOfDayIso(first),
      to: endOfDayExclusiveIso(today),
      label: `${labelForDay(first)} - ${labelForDay(today)}`,
    }
  }
  if (period === 'range' && customFrom && customTo && customFrom <= customTo) {
    return {
      from: startOfDayIso(customFrom),
      to: endOfDayExclusiveIso(customTo),
      label: `${labelForDay(customFrom)} - ${labelForDay(customTo)}`,
    }
  }
  return { from: null, to: null, label: 'Semua waktu' }
}

export default function AdminAudit() {
  const [rows, setRows] = useState<AdminAuditRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [entityType, setEntityType] = useState('')
  const [action, setAction] = useState('')
  const [actorInput, setActorInput] = useState('')
  const [actor, setActor] = useState('')
  const [reloadKey, setReloadKey] = useState(0)

  const [exportOpen, setExportOpen] = useState(false)
  const [exportPeriod, setExportPeriod] = useState('today')
  const [exportFrom, setExportFrom] = useState('')
  const [exportTo, setExportTo] = useState('')
  const [exportFormat, setExportFormat] = useState('xlsx')
  const [exportScope, setExportScope] = useState('all')
  const [sheetMode, setSheetMode] = useState('daily')
  const [exporting, setExporting] = useState(false)
  const showToast = useAppStore((s) => s.showToast)

  const hasFilter = Boolean(entityType || action || actor)
  const filterSummary = [
    entityType ? auditEntityLabels[entityType] ?? entityType : 'Semua entitas',
    action ? auditActionLabels[action] ?? action : 'Semua aksi',
    actor ? `Aktor: ${actor}` : 'Semua aktor',
  ].join(' | ')

  const load = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const result = await fetchAdminAuditLogs({
        action,
        entityType,
        actor,
        limit: PAGE_SIZE + 1,
        offset: (page - 1) * PAGE_SIZE,
      })
      setRows(result.slice(0, PAGE_SIZE))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Log audit gagal dimuat.')
      setRows([])
    } finally {
      setLoading(false)
    }
  }, [action, actor, entityType, page, reloadKey])

  useEffect(() => {
    void load()
  }, [load])

  const hasMore = rows.length === PAGE_SIZE
  const summary = useMemo(() => ({
    registration: rows.filter((row) => row.entityType === 'registration').length,
    program: rows.filter((row) => row.entityType === 'program').length,
    payment: rows.filter((row) => row.entityType === 'payment_transaction').length,
    nominal: rows.reduce((sum, row) => sum + (row.paymentStatus === 'PAID' ? row.amount ?? 0 : 0), 0),
  }), [rows])

  const openExport = () => {
    const today = dayPart(Date.now())
    setExportPeriod('range')
    setExportFrom(`${today.slice(0, 7)}-01`)
    setExportTo(today)
    setExportOpen(true)
  }

  useEffect(() => {
    if (!exportOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !exporting) setExportOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [exportOpen, exporting])

  const exportRange = useMemo(
    () => buildDateRange(exportPeriod, exportFrom, exportTo),
    [exportPeriod, exportFrom, exportTo],
  )
  const rangeInvalid = exportPeriod === 'range' && (!exportFrom || !exportTo || exportFrom > exportTo)

  const applyActor = (event: FormEvent) => {
    event.preventDefault()
    setPage(1)
    setActor(actorInput.trim())
  }

  const resetFilters = () => {
    setEntityType('')
    setAction('')
    setActorInput('')
    setActor('')
    setPage(1)
  }

  const handleExport = async () => {
    if (exporting || rangeInvalid) return
    setExporting(true)
    try {
      const baseFilters = {
        action,
        entityType,
        actor,
        from: exportRange.from,
        to: exportRange.to,
      }
      const exportRows = exportScope === 'page'
        ? rows.filter((row) => {
          const created = new Date(row.createdAt).getTime()
          if (exportRange.from && created < new Date(exportRange.from).getTime()) return false
          if (exportRange.to && created >= new Date(exportRange.to).getTime()) return false
          return true
        })
        : await fetchAllAdminAuditLogs(baseFilters)

      const { exportAuditCsv, exportAuditXlsx } = await import('@/lib/auditExport')
      if (exportFormat === 'csv') {
        exportAuditCsv(exportRows)
      } else {
        await exportAuditXlsx(exportRows, {
          periodLabel: exportRange.label,
          filterSummary,
          sheetMode: sheetMode === 'daily' ? 'daily' : 'single',
          fileRangeTag: fileRangeTagFor(exportPeriod, exportFrom, exportTo),
        })
      }
      showToast(`File berhasil diunduh (${exportRows.length} entri, ${exportRange.label})`, 'success')
      setExportOpen(false)
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Ekspor log audit gagal.', 'error')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div>
        <span className="pill"><Clock size={13} /> Log Audit</span>
        <h1 className="mt-3 font-display text-2xl font-extrabold sm:text-3xl">Riwayat aktivitas admin</h1>
        <p className="mt-1.5 text-sm text-muted">
          Catatan seluruh aksi admin, pengiriman formulir pendaftaran, dan notifikasi pembayaran dari tabel <code className="font-mono text-xs">admin_audit_logs</code>.
        </p>
      </div>

      <div className="card space-y-3">
        <form onSubmit={applyActor} className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="audit-actor" className="label">Cari aktor</label>
            <div className="relative">
              <MagnifyingGlass size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                id="audit-actor"
                className="input !pl-10"
                value={actorInput}
                onChange={(event) => setActorInput(event.target.value)}
                placeholder="Email admin, siswa, atau midtrans:webhook"
              />
            </div>
          </div>
          <button type="submit" className="btn btn-primary !py-2.5 !text-xs">Terapkan</button>
          <button
            type="button"
            onClick={() => setReloadKey((value) => value + 1)}
            className="btn btn-outline !py-2.5 !text-xs"
          >
            <ArrowsClockwise size={14} /> Muat ulang
          </button>
        </form>
        <div className="grid gap-3 sm:grid-cols-2">
          <Select
            label="Jenis entitas"
            value={entityType}
            onChange={(value) => { setEntityType(value); setPage(1) }}
            options={[{ value: '', label: 'Semua entitas' }, ...auditEntityOptions]}
          />
          <Select
            label="Aksi"
            value={action}
            onChange={(value) => { setAction(value); setPage(1) }}
            options={[{ value: '', label: 'Semua aksi' }, ...auditActionOptions]}
            searchable
          />
        </div>
        {hasFilter && (
          <button type="button" onClick={resetFilters} className="text-xs font-bold text-accent hover:underline">
            Reset semua filter
          </button>
        )}
      </div>

      <div className="card border-accent/35 bg-[color-mix(in_srgb,var(--accent-soft)_65%,var(--surface))] p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0 flex-1">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-accent">
              <FileXls size={15} /> Ekspor
            </p>
            <h2 className="mt-1 font-display text-base font-extrabold">Ekspor log audit</h2>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              Pilih periode dan format file. Excel berisi kop Evenlyns, logo, status pembayaran, nominal yang sudah dibayar, dan satu sheet per tanggal.
            </p>
          </div>
          <button
            type="button"
            onClick={openExport}
            className="btn btn-primary !px-6 !py-3 !text-sm"
          >
            <Download size={17} /> Pilih periode ekspor
          </button>
        </div>
      </div>

      {!loading && !error && rows.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="card !p-3 text-center">
            <p className="text-[11px] text-muted">Entri halaman ini</p>
            <p className="font-display text-lg font-extrabold">{rows.length}</p>
          </div>
          <div className="card !p-3 text-center">
            <p className="text-[11px] text-muted">Pendaftaran</p>
            <p className="font-display text-lg font-extrabold">{summary.registration}</p>
          </div>
          <div className="card !p-3 text-center">
            <p className="text-[11px] text-muted">Program</p>
            <p className="font-display text-lg font-extrabold">{summary.program}</p>
          </div>
          <div className="card !p-3 text-center">
            <p className="text-[11px] text-muted">Nominal dibayar</p>
            <p className="font-display text-base font-extrabold">{summary.nominal > 0 ? rupiahFormatter.format(summary.nominal) : '-'}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className="card py-12 text-center text-sm text-muted" role="status">Memuat log audit...</div>
      ) : error ? (
        <EmptyState
          icon={<ShieldCheck size={24} />}
          title="Log audit tidak dapat dimuat"
          description={error}
          action={<button type="button" onClick={() => setReloadKey((value) => value + 1)} className="btn btn-primary !text-xs">Coba lagi</button>}
        />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Clock size={24} />}
          title={hasFilter ? 'Tidak ada log yang cocok' : 'Belum ada log audit'}
          description={hasFilter ? 'Coba ubah atau reset filter untuk melihat catatan lain.' : 'Aksi admin dan notifikasi pembayaran akan tercatat otomatis di sini.'}
          action={hasFilter ? <button type="button" onClick={resetFilters} className="btn btn-outline !text-xs">Reset filter</button> : undefined}
        />
      ) : (
        <div className="card !p-0 overflow-hidden">
          <div className="border-b border-line px-4 py-3">
            <p className="text-xs font-bold">Halaman {page}</p>
          </div>
          <ul className="divide-y divide-line">
            {rows.map((row) => (
              <li key={row.id} className="px-4 py-3.5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-xs font-extrabold">{auditActionLabels[row.action] ?? row.action}</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${entityTone[row.entityType] ?? 'bg-bg text-muted'}`}>
                      {auditEntityLabels[row.entityType] ?? row.entityType}
                    </span>
                    {row.paymentStatus && (
                      <span className="rounded-full bg-bg px-2 py-0.5 text-[10px] font-semibold text-muted">
                        {paymentStatusLabels[row.paymentStatus as keyof typeof paymentStatusLabels] ?? row.paymentStatus}
                      </span>
                    )}
                    {row.paymentStatus === 'PAID' && row.amount != null && (
                      <span className="font-mono text-[11px] font-bold text-ink">{rupiahFormatter.format(row.amount)}</span>
                    )}
                  </div>
                  <span className="text-[11px] text-muted">{formatDateTime(row.createdAt)}</span>
                </div>
                {row.note && <p className="mt-1.5 break-words text-xs leading-relaxed text-muted">{row.note}</p>}
                <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
                  <span className="break-all">Oleh: <strong className="font-semibold text-ink">{row.actorEmail}</strong></span>
                  {row.registrationNumber && <span>Pendaftaran: <strong className="font-semibold text-ink">{row.registrationNumber}</strong>{row.registrationName ? ` (${row.registrationName})` : ''}</span>}
                </div>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
            <p className="text-xs text-muted">Menampilkan {rows.length} entri</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page <= 1}
                className="btn btn-outline !px-3 !py-1.5 !text-[11px]"
              >
                Sebelumnya
              </button>
              <button
                type="button"
                onClick={() => setPage((value) => value + 1)}
                disabled={!hasMore}
                className="btn btn-outline !px-3 !py-1.5 !text-[11px]"
              >
                Berikutnya
              </button>
            </div>
          </div>
        </div>
      )}

      {exportOpen && (
        <div
          className="backdrop-in fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-4 backdrop-blur-sm"
          onClick={() => { if (!exporting) setExportOpen(false) }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pengaturan ekspor log audit"
            onClick={(event) => event.stopPropagation()}
            className="modal-in card max-h-[90vh] w-full max-w-lg overflow-y-auto !p-0 shadow-modal"
          >
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <div>
                <h2 className="font-display text-base font-extrabold">Ekspor log audit</h2>
                <p className="mt-0.5 text-xs text-muted">Pilih periode dan format file yang diunduh.</p>
              </div>
              <button
                type="button"
                onClick={() => setExportOpen(false)}
                disabled={exporting}
                aria-label="Tutup dialog ekspor"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-bg text-muted transition-colors hover:text-ink"
              >
                <X size={18} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <Select
                label="Periode ekspor"
                value={exportPeriod}
                onChange={setExportPeriod}
                options={periodOptions}
              />

              {exportPeriod === 'range' && (
                <div className="grid gap-3 rounded-2xl bg-bg p-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor="export-from" className="label">Dari tanggal (WIB)</label>
                    <input
                      id="export-from"
                      type="date"
                      className="input"
                      value={exportFrom}
                      max={exportTo || dayPart(Date.now())}
                      onChange={(event) => setExportFrom(event.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="export-to" className="label">Sampai tanggal (WIB)</label>
                    <input
                      id="export-to"
                      type="date"
                      className="input"
                      value={exportTo}
                      min={exportFrom || undefined}
                      max={dayPart(Date.now())}
                      onChange={(event) => setExportTo(event.target.value)}
                    />
                  </div>
                  {rangeInvalid && <p className="text-xs font-bold text-danger sm:col-span-2">Tanggal mulai tidak boleh kosong atau setelah tanggal akhir.</p>}
                </div>
              )}

              <Select
                label="Format file"
                value={exportFormat}
                onChange={setExportFormat}
                options={formatOptions}
              />

              <div className="grid gap-3 sm:grid-cols-2">
                <Select
                  label="Cakupan data"
                  value={exportScope}
                  onChange={setExportScope}
                  options={scopeOptions}
                />
                {exportFormat === 'xlsx' && (
                  <Select
                    label="Pembagian sheet"
                    value={sheetMode}
                    onChange={setSheetMode}
                    options={sheetModes}
                  />
                )}
              </div>

              <div className="rounded-2xl bg-bg p-3 text-[11px] leading-relaxed text-muted">
                <p>Periode: <strong className="font-semibold text-ink">{rangeInvalid ? 'Belum valid' : exportRange.label}</strong></p>
                <p className="mt-1">Filter tabel: <strong className="font-semibold text-ink">{filterSummary}</strong></p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line pt-4">
                <button
                  type="button"
                  onClick={() => setExportOpen(false)}
                  disabled={exporting}
                  className="btn btn-outline !text-xs"
                >
                  Batal
                </button>
                <button
                  type="button"
                  onClick={() => void handleExport()}
                  disabled={exporting || rangeInvalid}
                  className="btn btn-primary !px-5 !text-xs"
                >
                  <Download size={15} /> {exporting ? 'Menyiapkan file...' : 'Unduh sekarang'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
