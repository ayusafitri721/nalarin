export const auditActionLabels: Record<string, string> = {
  SUBMITTED: 'Pendaftaran dikirim',
  CANCEL_REGISTRATION: 'Pendaftaran dibatalkan',
  RESEND_PAYMENT_INFO: 'Kirim ulang info pembayaran',
  RESEND_ACTIVATION: 'Kirim ulang email aktivasi',
  ACCOUNT_STATUS_CHANGED: 'Status akun diubah',
  ACTIVATION_ISSUE: 'Kendala aktivasi dicatat',
  FOLLOW_UP_EXPIRED: 'Tindak lanjut daftar ulang',
  PAYMENT_RETRY: 'Peringatan coba bayar lagi',
  CREATE_PROGRAM: 'Program ditambahkan',
  UPDATE_PROGRAM: 'Program diperbarui',
  ACTIVATE_PROGRAM: 'Program diaktifkan',
  DEACTIVATE_PROGRAM: 'Program dinonaktifkan',
  PAYMENT_PAID: 'Pembayaran lunas',
  PAYMENT_PENDING: 'Menunggu pembayaran',
  PAYMENT_FAILED: 'Pembayaran gagal',
  PAYMENT_EXPIRED: 'Pembayaran kedaluwarsa',
  PAYMENT_REFUNDED: 'Pembayaran dikembalikan',
  PAYMENT_UNPAID: 'Status pembayaran belum dibayar',
}

export const auditEntityLabels: Record<string, string> = {
  registration: 'Pendaftaran',
  program: 'Program',
  payment_transaction: 'Transaksi pembayaran',
}

export const auditActionOptions = Object.entries(auditActionLabels).map(([value, label]) => ({ value, label }))
export const auditEntityOptions = Object.entries(auditEntityLabels).map(([value, label]) => ({ value, label }))
