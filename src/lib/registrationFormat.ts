import {
  educationLevelOptions,
  genderOptions,
  referralSourceOptions,
  selectionPathwayOptions,
} from './registrationValidation'

export const rupiahFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
})

export const dateTimeFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
})

export function formatRupiah(value: number): string {
  return rupiahFormatter.format(value)
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return dateTimeFormatter.format(date)
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '-'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '-'
  return dateFormatter.format(date)
}

export function labelFromOptions(options: Array<{ value: string; label: string }>, value: string | null | undefined): string {
  if (!value) return '-'
  return options.find((option) => option.value === value)?.label ?? value
}

export const genderLabel = (value: string | null | undefined) => {
  if (!value) return '-'
  if (value === 'LAKI_LAKI') return 'Laki-laki'
  if (value === 'PEREMPUAN') return 'Perempuan'
  return value
}

export const educationLevelLabel = (level: string | null | undefined, other?: string | null) => {
  if (!level) return '-'
  if (level === 'OTHER') return other || 'Other'
  return labelFromOptions(educationLevelOptions, level)
}

export const referralSourceLabel = (value: string | null | undefined, other?: string | null) => {
  if (!value) return '-'
  if (value === 'OTHER') return other || 'Other'
  return labelFromOptions(referralSourceOptions, value)
}

export const selectionPathwayLabel = (value: string | null | undefined) => {
  if (!value) return '-'
  return labelFromOptions(selectionPathwayOptions, value)
}

export const genderValues = genderOptions
