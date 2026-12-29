import ExcelJS from 'exceljs'
import { auditActionLabels, auditEntityLabels } from './auditLabels'
import { paymentStatusLabels } from '@/components/RegistrationBadges'
import { rupiahFormatter } from './registrationFormat'
import type { AdminAuditRow } from './adminAudit'

const NAVY = 'FF06367B'
const PINK = 'FFF48FAB'
const SOFT_BLUE = 'FFEAF1FF'
const ZEBRA = 'FFF7FAFF'
const INK = 'FF153382'
const MUTED = 'FF5B6475'
const LINE = 'FFD4E3FC'

const COLUMNS = [
  { header: 'No.', width: 7 },
  { header: 'Waktu (WIB)', width: 20 },
  { header: 'Aksi', width: 26 },
  { header: 'Entitas', width: 20 },
  { header: 'Pendaftaran', width: 25 },
  { header: 'Status bayar', width: 16 },
  { header: 'Nominal (Rp)', width: 18 },
  { header: 'Aktor', width: 36 },
  { header: 'Catatan', width: 58 },
] as const

const LAST_COLUMN = 'I'
const PAYMENT_COLUMN = 6
const AMOUNT_COLUMN = 7

const dateTimeFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const dayKeyFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Jakarta',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

const dayLabelFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

const shortDateFormat = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

export type AuditExportOptions = {
  periodLabel: string
  filterSummary: string
  sheetMode: 'daily' | 'single'
  fileRangeTag: string
}

function formatTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '-' : dateTimeFormat.format(date)
}

function paidAmount(row: AdminAuditRow): number | null {
  return row.paymentStatus === 'PAID' && typeof row.amount === 'number' ? row.amount : null
}

function paymentLabel(row: AdminAuditRow): string {
  if (!row.paymentStatus) return '-'
  return paymentStatusLabels[row.paymentStatus as keyof typeof paymentStatusLabels] ?? row.paymentStatus
}

function safeSheetName(value: string): string {
  return value.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || 'Log Audit'
}

function safeFileTag(value: string): string {
  return value.replace(/[^a-zA-Z0-9-]/g, '').slice(0, 60) || 'semua-waktu'
}

async function loadLogoBase64(): Promise<string | null> {
  try {
    const response = await fetch('/icons/icon-192.png')
    if (!response.ok) return null
    const blob = await response.blob()
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(String(reader.result).replace(/^data:image\/png;base64,/, ''))
      reader.onerror = () => resolve(null)
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

function groupByDay(rows: AdminAuditRow[]): Map<string, AdminAuditRow[]> {
  const groups = new Map<string, AdminAuditRow[]>()
  rows.forEach((row) => {
    const date = new Date(row.createdAt)
    const key = Number.isNaN(date.getTime()) ? 'Lainnya' : dayKeyFormat.format(date)
    const list = groups.get(key) ?? []
    list.push(row)
    groups.set(key, list)
  })
  return new Map([...groups.entries()].sort(([a], [b]) => a.localeCompare(b)))
}

function dayLabel(key: string): string {
  if (key === 'Lainnya') return 'Lainnya'
  return dayLabelFormat.format(new Date(`${key}T00:00:00+07:00`))
}

function estimateRowHeight(values: string[]): number {
  const lines = Math.max(...values.map((value, index) => {
    const capacity = Math.max(12, Math.floor(COLUMNS[index].width * 0.95))
    return Math.max(1, Math.ceil(value.length / capacity))
  }))
  return Math.min(96, Math.max(24, lines * 15 + 8))
}

function styleSheet(
  worksheet: ExcelJS.Worksheet,
  rows: AdminAuditRow[],
  options: AuditExportOptions,
  sheetTitle: string,
  logoId: number | null,
) {
  worksheet.properties.tabColor = { argb: NAVY }
  worksheet.pageSetup = {
    paperSize: 9,
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
  }
  worksheet.pageSetup.printTitlesRow = '5:5'
  worksheet.headerFooter.oddFooter = `&LEvenlyns&CHalaman &P dari &N&R${sheetTitle}`

  COLUMNS.forEach((column, index) => { worksheet.getColumn(index + 1).width = column.width })

  // Kop laporan: identitas Evenlyns + judul dan rentang periode, garis aksen pink, ringkasan filter.
  worksheet.mergeCells(`A1:${LAST_COLUMN}1`)
  const banner = worksheet.getRow(1)
  banner.height = 54
  const bannerCell = worksheet.getCell('A1')
  bannerCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
  bannerCell.value = {
    richText: [
      { text: 'EVENLYNS', font: { name: 'Plus Jakarta Sans', size: 16, bold: true, color: { argb: 'FFFFFFFF' } } },
      { text: `     LAPORAN LOG AUDIT  |  ${options.periodLabel}`, font: { name: 'Plus Jakarta Sans', size: 11, bold: true, color: { argb: 'FFFFFFFF' } } },
    ],
  }
  bannerCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 6 }
  if (logoId !== null) {
    worksheet.addImage(logoId, { tl: { col: 0.15, row: 0.14 }, ext: { width: 42, height: 42 }, editAs: 'oneCell' })
  }

  worksheet.mergeCells(`A2:${LAST_COLUMN}2`)
  const accent = worksheet.getRow(2)
  accent.height = 6
  worksheet.getCell('A2').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: PINK } }

  worksheet.mergeCells(`A3:${LAST_COLUMN}3`)
  const meta = worksheet.getRow(3)
  meta.height = 26
  const metaCell = worksheet.getCell('A3')
  metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: SOFT_BLUE } }
  metaCell.value = `Periode: ${options.periodLabel}   |   Sheet: ${sheetTitle}   |   Filter: ${options.filterSummary}   |   Dibuat: ${shortDateFormat.format(new Date())}`
  metaCell.font = { name: 'Inter', size: 9, color: { argb: NAVY } }
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1, wrapText: true }

  worksheet.getRow(4).height = 8

  const header = worksheet.getRow(5)
  header.height = 28
  header.values = COLUMNS.map((column) => column.header)
  header.eachCell((cell) => {
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: NAVY } }
    cell.font = { name: 'Plus Jakarta Sans', size: 10, bold: true, color: { argb: 'FFFFFFFF' } }
    cell.alignment = { vertical: 'middle', horizontal: Number(cell.col) === AMOUNT_COLUMN ? 'right' : 'left', indent: 1 }
    cell.border = {
      top: { style: 'thin', color: { argb: NAVY } },
      bottom: { style: 'thin', color: { argb: NAVY } },
    }
  })

  rows.forEach((row, index) => {
    const amount = paidAmount(row)
    const values: Array<string | number> = [
      index + 1,
      formatTime(row.createdAt),
      auditActionLabels[row.action] ?? row.action,
      auditEntityLabels[row.entityType] ?? row.entityType,
      row.registrationNumber ? `${row.registrationNumber}${row.registrationName ? ` - ${row.registrationName}` : ''}` : '-',
      paymentLabel(row),
      amount ?? '-',
      row.actorEmail,
      row.note ?? '-',
    ]
    const sheetRow = worksheet.addRow(values)
    sheetRow.height = estimateRowHeight(values.map(String))
    sheetRow.eachCell((cell) => {
      cell.font = { name: 'Inter', size: 9.5, color: { argb: INK } }
      cell.alignment = {
        vertical: 'top',
        horizontal: Number(cell.col) === 1 || Number(cell.col) === AMOUNT_COLUMN || Number(cell.col) === PAYMENT_COLUMN ? 'right' : 'left',
        wrapText: true,
        indent: 1,
      }
      cell.border = { bottom: { style: 'hair', color: { argb: LINE } } }
      if (Number(cell.col) === AMOUNT_COLUMN && typeof cell.value === 'number') cell.numFmt = '"Rp" #,##0'
      if (index % 2 === 1) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: ZEBRA } }
    })
  })

  const totalPaid = rows.reduce((sum, row) => sum + (paidAmount(row) ?? 0), 0)
  const footerRow = worksheet.addRow([])
  footerRow.height = 26
  worksheet.mergeCells(`A${footerRow.number}:${LAST_COLUMN}${footerRow.number}`)
  const footerCell = worksheet.getCell(`A${footerRow.number}`)
  footerCell.value = `Jumlah entri: ${rows.length}   |   Total nominal sudah dibayar: ${totalPaid > 0 ? rupiahFormatter.format(totalPaid) : '-'}`
  footerCell.font = { name: 'Inter', size: 9, bold: true, color: { argb: MUTED } }
  footerCell.alignment = { vertical: 'middle', horizontal: 'right', indent: 1 }
  footerCell.border = { top: { style: 'thin', color: { argb: NAVY } } }

  worksheet.views = [{ state: 'frozen', ySplit: 5 }]
  worksheet.autoFilter = { from: { row: 5, column: 1 }, to: { row: 5, column: COLUMNS.length } }
}

async function downloadBuffer(buffer: BlobPart, filename: string) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function exportAuditXlsx(rows: AdminAuditRow[], options: AuditExportOptions): Promise<number> {
  if (!rows.length) throw new Error('Tidak ada entri untuk diekspor.')
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Evenlyns Admin'
  workbook.title = `Laporan Log Audit - ${options.periodLabel}`
  workbook.created = new Date()

  const logoBase64 = await loadLogoBase64()
  const logoId = logoBase64 ? workbook.addImage({ base64: logoBase64, extension: 'png' }) : null

  const groups = options.sheetMode === 'daily'
    ? groupByDay(rows)
    : new Map([['all', rows]])

  groups.forEach((groupRows, key) => {
    const title = options.sheetMode === 'daily' ? dayLabel(key) : options.periodLabel
    const worksheet = workbook.addWorksheet(safeSheetName(title))
    styleSheet(worksheet, groupRows, options, title, logoId)
  })

  const dateTag = new Date().toISOString().slice(0, 10)
  await downloadBuffer(
    await workbook.xlsx.writeBuffer() as BlobPart,
    `evenlyns-log-audit-${safeFileTag(options.fileRangeTag)}-${dateTag}.xlsx`,
  )
  return rows.length
}

export function exportAuditCsv(rows: AdminAuditRow[]): void {
  const header = ['No.', 'Waktu (WIB)', 'Aksi', 'Entitas', 'Pendaftaran', 'Status bayar', 'Nominal (Rp) sudah dibayar', 'Aktor', 'Catatan']
  const escapeCell = (value: string) => {
    const safe = value !== '-' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
    return `"${safe.replace(/"/g, '""')}"`
  }
  const lines = rows.map((row, index) => {
    const amount = paidAmount(row)
    return [
      String(index + 1),
      formatTime(row.createdAt),
      auditActionLabels[row.action] ?? row.action,
      auditEntityLabels[row.entityType] ?? row.entityType,
      row.registrationNumber ?? '',
      paymentLabel(row),
      amount == null ? '' : String(amount),
      row.actorEmail,
      row.note ?? '',
    ].map((cell) => escapeCell(String(cell))).join(',')
  })
  const csv = `\uFEFF${[header.map(escapeCell).join(','), ...lines].join('\r\n')}`
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `evenlyns-log-audit-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
