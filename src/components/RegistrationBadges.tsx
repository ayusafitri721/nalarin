import type { ReactNode } from 'react'
import type { AccountStatus, PaymentStatus, RegistrationStatus } from '@/types/registration'
import { cn } from '@/lib/utils'

type Tone = 'warning' | 'success' | 'danger' | 'muted' | 'accent'

const toneClasses: Record<Tone, string> = {
  warning: 'bg-warning/15 text-warning',
  success: 'bg-success/15 text-success',
  danger: 'bg-danger/15 text-danger',
  muted: 'bg-bg text-muted border border-line',
  accent: 'bg-accent-soft text-accent',
}

export const registrationStatusLabels: Record<RegistrationStatus, string> = {
  PENDING_PAYMENT: 'Menunggu Pembayaran',
  COMPLETED: 'Selesai',
  CANCELLED: 'Dibatalkan',
  EXPIRED: 'Kedaluwarsa',
}

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  UNPAID: 'Belum Membayar',
  PENDING: 'Sedang Diproses',
  PAID: 'Pembayaran Berhasil',
  FAILED: 'Pembayaran Gagal',
  EXPIRED: 'Kedaluwarsa',
  REFUNDED: 'Dana Dikembalikan',
}

export const accountStatusLabels: Record<AccountStatus, string> = {
  NOT_CREATED: 'Akun Belum Dibuat',
  INVITED: 'Undangan Dikirim',
  ACTIVE: 'Akun Aktif',
  SUSPENDED: 'Akun Dinonaktifkan',
}

const registrationTones: Record<RegistrationStatus, Tone> = {
  PENDING_PAYMENT: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'danger',
  EXPIRED: 'muted',
}

const paymentTones: Record<PaymentStatus, Tone> = {
  UNPAID: 'warning',
  PENDING: 'accent',
  PAID: 'success',
  FAILED: 'danger',
  EXPIRED: 'muted',
  REFUNDED: 'accent',
}

const accountTones: Record<AccountStatus, Tone> = {
  NOT_CREATED: 'muted',
  INVITED: 'accent',
  ACTIVE: 'success',
  SUSPENDED: 'danger',
}

export function StatusBadge({ tone, children, className }: { tone: Tone; children: ReactNode; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-extrabold leading-none', toneClasses[tone], className)}>
      {children}
    </span>
  )
}

export function RegistrationStatusBadge({ status }: { status: RegistrationStatus }) {
  return <StatusBadge tone={registrationTones[status]}>{registrationStatusLabels[status]}</StatusBadge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <StatusBadge tone={paymentTones[status]}>{paymentStatusLabels[status]}</StatusBadge>
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return <StatusBadge tone={accountTones[status]}>{accountStatusLabels[status]}</StatusBadge>
}
