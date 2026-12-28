import { defaultProgramSeed } from '@/data/programs'
import type {
  AccountStatus,
  AuditLogEntry,
  PaymentTransaction,
  Program,
  ProgramSaveInput,
  ProgramStatus,
  Registration,
  RegistrationDetail,
  RegistrationInput,
  RegistrationStatusSummary,
} from '@/types/registration'
import { normalizePhone, phoneRegex } from './registrationValidation'
import { RegistrationError } from './registrationErrors'

const STORAGE_KEY = 'evenlyns-registrations-local-v1'

type LocalProgram = Omit<Program, 'registeredCount' | 'quotaRemaining' | 'isAvailable'>

interface LocalStore {
  programs: LocalProgram[]
  registrations: Registration[]
  transactions: PaymentTransaction[]
  auditLogs: AuditLogEntry[]
  counters: Record<string, number>
}

const now = () => new Date().toISOString()

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  return `local-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function seedStore(): LocalStore {
  const timestamp = now()
  return {
    programs: defaultProgramSeed.map((program) => ({ ...program, createdAt: timestamp, updatedAt: timestamp })),
    registrations: [],
    transactions: [],
    auditLogs: [],
    counters: {},
  }
}

function load(): LocalStore {
  if (typeof window === 'undefined') return seedStore()
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      const fresh = seedStore()
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh))
      return fresh
    }
    const parsed = JSON.parse(raw) as Partial<LocalStore>
    const store: LocalStore = {
      programs: Array.isArray(parsed.programs) && parsed.programs.length > 0 ? parsed.programs : seedStore().programs,
      registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      counters: parsed.counters && typeof parsed.counters === 'object' ? parsed.counters : {},
    }
    return store
  } catch {
    return seedStore()
  }
}

function save(store: LocalStore): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
    window.dispatchEvent(new CustomEvent('evenlyns:registration-local-updated'))
  } catch {
    // localStorage bisa penuh atau diblokir; biarkan pemanggil menangani state berikutnya.
  }
}

function activeCountForProgram(store: LocalStore, programId: string): number {
  return store.registrations.filter(
    (registration) => registration.programId === programId
      && (registration.registrationStatus === 'PENDING_PAYMENT' || registration.registrationStatus === 'COMPLETED'),
  ).length
}

function withProgramStats(store: LocalStore, program: LocalProgram): Program {
  const registeredCount = activeCountForProgram(store, program.id)
  const quotaRemaining = Math.max(program.quota - registeredCount, 0)
  return {
    ...program,
    registeredCount,
    quotaRemaining,
    isAvailable: program.status === 'ACTIVE' && program.quota > 0 && quotaRemaining > 0,
  }
}

function validateInput(input: RegistrationInput): string | null {
  if (input.fullName.trim().length < 2) return 'Nama lengkap minimal 2 karakter.'
  if (!/^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/.test(input.email.trim())) return 'Format email tidak valid.'
  if (!phoneRegex.test(normalizePhone(input.phone))) return 'Nomor WhatsApp tidak valid.'
  if (input.gender && !['LAKI_LAKI', 'PEREMPUAN'].includes(input.gender)) return 'Jenis kelamin tidak valid.'
  if (input.dateOfBirth && Number.isNaN(new Date(input.dateOfBirth).getTime())) return 'Tanggal lahir tidak valid.'
  if (input.schoolName.trim().length < 2) return 'Asal sekolah wajib diisi.'
  if (!['SMA', 'SMK', 'MA', 'GAP_YEAR', 'OTHER'].includes(input.educationLevel)) return 'Jenjang pendidikan tidak valid.'
  if (input.educationLevel === 'OTHER' && !input.educationLevelOther.trim()) return 'Sebutkan jenjang pendidikan lainnya.'
  if (!Number.isInteger(input.graduationYear) || input.graduationYear < 2000 || input.graduationYear > 2100) return 'Tahun kelulusan tidak valid.'
  if (input.city.trim().length < 2) return 'Kota domisili wajib diisi.'
  if (!input.programId) return 'Pilih program belajar.'
  if (input.targetUniversity.trim().length < 2) return 'Target universitas wajib diisi.'
  if (input.targetStudyProgram.trim().length < 2) return 'Target program studi wajib diisi.'
  if (!input.selectionPathway) return 'Pilih jalur seleksi.'
  const currentYear = new Date().getFullYear()
  if (!Number.isInteger(input.selectionYear) || input.selectionYear < currentYear - 1 || input.selectionYear > currentYear + 5) return 'Tahun seleksi tidak valid.'
  if (input.referralSource && !['INSTAGRAM', 'TIKTOK', 'TEMAN', 'SEKOLAH', 'WEBSITE', 'OTHER'].includes(input.referralSource)) return 'Sumber informasi tidak valid.'
  if (input.referralSource === 'OTHER' && !input.referralSourceOther.trim()) return 'Sebutkan dari mana kamu mengetahui Evenlyns.'
  return null
}

function slugify(value: string): string {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'program'
}

export function localListPublicPrograms(): Program[] {
  const store = load()
  return store.programs
    .filter((program) => program.status === 'ACTIVE')
    .map((program) => withProgramStats(store, program))
}

export function localSubmitRegistration(input: RegistrationInput): Registration {
  const validationError = validateInput(input)
  if (validationError) throw new RegistrationError('VALIDATION_ERROR', validationError)
  const store = load()
  const normalizedEmail = input.email.trim().toLowerCase()
  if (store.registrations.some(
    (registration) => registration.email.toLowerCase() === normalizedEmail
      && (registration.registrationStatus === 'PENDING_PAYMENT' || registration.registrationStatus === 'COMPLETED'),
  )) {
    throw new RegistrationError('EMAIL_EXISTS', 'Email ini sudah terdaftar. Gunakan email lain atau cek status pendaftaranmu.')
  }
  const program = store.programs.find((item) => item.id === input.programId)
  if (!program || program.status !== 'ACTIVE') {
    throw new RegistrationError('PROGRAM_INACTIVE', 'Program yang dipilih sedang tidak tersedia.')
  }
  const activeCount = activeCountForProgram(store, program.id)
  if (program.quota <= 0 || activeCount >= program.quota) {
    throw new RegistrationError('QUOTA_FULL', 'Kuota program sudah penuh.')
  }
  const year = input.selectionYear
  const nextNumber = (store.counters[String(year)] ?? 0) + 1
  store.counters[String(year)] = nextNumber
  const registrationNumber = `EVL-${year}-${String(nextNumber).padStart(6, '0')}`
  const timestamp = now()
  const registration: Registration = {
    id: createId(),
    registrationNumber,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: normalizePhone(input.phone),
    gender: input.gender || null,
    dateOfBirth: input.dateOfBirth || null,
    schoolName: input.schoolName.trim(),
    educationLevel: input.educationLevel,
    educationLevelOther: input.educationLevel === 'OTHER' ? input.educationLevelOther.trim() : null,
    graduationYear: input.graduationYear,
    city: input.city.trim(),
    cityCode: input.cityCode?.trim() || null,
    schoolCity: input.schoolCity?.trim() || null,
    schoolCityCode: input.schoolCityCode?.trim() || null,
    schoolNpsn: input.schoolNpsn?.trim() || null,
    schoolMajor: input.schoolMajor.trim() || null,
    programId: program.id,
    programNameSnapshot: program.name,
    programPriceSnapshot: program.price,
    programDurationSnapshot: program.duration,
    targetUniversity: input.targetUniversity.trim(),
    targetStudyProgram: input.targetStudyProgram.trim(),
    selectionPathway: input.selectionPathway,
    selectionYear: input.selectionYear,
    referralSource: input.referralSource || null,
    referralSourceOther: input.referralSource === 'OTHER' ? input.referralSourceOther.trim() : null,
    motivation: input.motivation.trim() || null,
    additionalNotes: input.additionalNotes.trim() || null,
    registrationStatus: 'PENDING_PAYMENT',
    paymentStatus: 'UNPAID',
    accountStatus: 'NOT_CREATED',
    accountCreatedAt: null,
    accountActivatedAt: null,
    cancellationReason: null,
    submittedAt: timestamp,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  const transaction: PaymentTransaction = {
    id: createId(),
    registrationId: registration.id,
    paymentProvider: null,
    providerTransactionId: null,
    orderId: `ORDER-${registrationNumber}`,
    amount: registration.programPriceSnapshot,
    paymentMethod: null,
    paymentStatus: 'UNPAID',
    paidAt: null,
    expiresAt: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
    failureReason: null,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  const log: AuditLogEntry = {
    id: createId(),
    registrationId: registration.id,
    actorEmail: registration.email,
    entityType: 'registration',
    entityId: registration.id,
    action: 'SUBMITTED',
    note: 'Pendaftaran dikirim melalui formulir publik',
    createdAt: timestamp,
  }
  store.registrations.unshift(registration)
  store.transactions.unshift(transaction)
  store.auditLogs.unshift(log)
  save(store)
  return registration
}

export function localGetRegistrationStatus(registrationNumber: string, email: string): RegistrationStatusSummary | null {
  const number = registrationNumber.trim().toUpperCase()
  const normalizedEmail = email.trim().toLowerCase()
  const registration = load().registrations.find(
    (item) => item.registrationNumber.toUpperCase() === number && item.email.toLowerCase() === normalizedEmail,
  )
  if (!registration) return null
  return {
    registrationNumber: registration.registrationNumber,
    fullName: registration.fullName,
    email: registration.email,
    programNameSnapshot: registration.programNameSnapshot,
    programPriceSnapshot: registration.programPriceSnapshot,
    programDurationSnapshot: registration.programDurationSnapshot,
    targetUniversity: registration.targetUniversity,
    targetStudyProgram: registration.targetStudyProgram,
    registrationStatus: registration.registrationStatus,
    paymentStatus: registration.paymentStatus,
    accountStatus: registration.accountStatus,
    submittedAt: registration.submittedAt,
  }
}

function addAuditLog(store: LocalStore, registrationId: string | null, action: string, note: string, entityType = 'registration'): AuditLogEntry {
  const log: AuditLogEntry = {
    id: createId(),
    registrationId,
    actorEmail: 'admin@evenlyns.local',
    entityType,
    entityId: registrationId,
    action,
    note,
    createdAt: now(),
  }
  store.auditLogs.unshift(log)
  return log
}

export function localAdminListRegistrations(): Registration[] {
  return [...load().registrations].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function localAdminGetRegistrationDetail(id: string): RegistrationDetail | null {
  const store = load()
  const registration = store.registrations.find((item) => item.id === id)
  if (!registration) return null
  return {
    registration,
    transactions: store.transactions.filter((transaction) => transaction.registrationId === id),
    events: store.auditLogs.filter((event) => event.registrationId === id),
  }
}

export function localAdminListPrograms(): Program[] {
  const store = load()
  return store.programs.map((program) => withProgramStats(store, program))
}

export function localAdminSaveProgram(input: ProgramSaveInput): Program {
  const name = input.name.trim()
  if (name.length < 2) throw new RegistrationError('VALIDATION_ERROR', 'Nama program minimal 2 karakter.')
  if (!Number.isFinite(input.price) || input.price < 0) throw new RegistrationError('VALIDATION_ERROR', 'Harga program tidak valid.')
  if (!Number.isFinite(input.quota) || input.quota < 1) throw new RegistrationError('VALIDATION_ERROR', 'Kuota program minimal 1.')
  if (!input.duration.trim()) throw new RegistrationError('VALIDATION_ERROR', 'Durasi program wajib diisi.')
  const store = load()
  const timestamp = now()
  if (input.id) {
    const index = store.programs.findIndex((program) => program.id === input.id)
    if (index < 0) throw new RegistrationError('NOT_FOUND', 'Program tidak ditemukan.')
    const existing = store.programs[index]
    const updated: LocalProgram = {
      ...existing,
      slug: input.slug?.trim() || existing.slug,
      name,
      description: input.description.trim(),
      price: Math.round(input.price),
      duration: input.duration.trim(),
      benefits: input.benefits.map((benefit) => benefit.trim()).filter(Boolean),
      quota: Math.round(input.quota),
      status: input.status,
      updatedAt: timestamp,
    }
    store.programs[index] = updated
    addAuditLog(store, null, 'UPDATE_PROGRAM', `Program ${updated.name} diperbarui`, 'program')
    save(store)
    return withProgramStats(store, updated)
  }
  let slug = slugify(input.slug?.trim() || name)
  let suffix = 2
  while (store.programs.some((program) => program.slug === slug)) {
    slug = `${slugify(input.slug?.trim() || name)}-${suffix}`
    suffix += 1
  }
  const created: LocalProgram = {
    id: createId(),
    slug,
    name,
    description: input.description.trim(),
    price: Math.round(input.price),
    duration: input.duration.trim(),
    benefits: input.benefits.map((benefit) => benefit.trim()).filter(Boolean),
    quota: Math.round(input.quota),
    status: input.status,
    createdAt: timestamp,
    updatedAt: timestamp,
  }
  store.programs.push(created)
  addAuditLog(store, null, 'CREATE_PROGRAM', `Program ${created.name} ditambahkan`, 'program')
  save(store)
  return withProgramStats(store, created)
}

export function localAdminSetProgramStatus(id: string, status: ProgramStatus): Program {
  const store = load()
  const program = store.programs.find((item) => item.id === id)
  if (!program) throw new RegistrationError('NOT_FOUND', 'Program tidak ditemukan.')
  program.status = status
  program.updatedAt = now()
  addAuditLog(store, null, status === 'ACTIVE' ? 'ACTIVATE_PROGRAM' : 'DEACTIVATE_PROGRAM', `Program ${program.name} diubah menjadi ${status}`, 'program')
  save(store)
  return withProgramStats(store, program)
}

function findRegistration(store: LocalStore, id: string): Registration {
  const registration = store.registrations.find((item) => item.id === id)
  if (!registration) throw new RegistrationError('NOT_FOUND', 'Pendaftaran tidak ditemukan.')
  return registration
}

export function localAdminCancelRegistration(id: string, reason: string): Registration {
  if (!reason.trim()) throw new RegistrationError('VALIDATION_ERROR', 'Alasan pembatalan wajib diisi.')
  const store = load()
  const registration = findRegistration(store, id)
  if (!['PENDING_PAYMENT', 'EXPIRED'].includes(registration.registrationStatus)) {
    throw new RegistrationError('INVALID_STATUS', 'Hanya pendaftaran yang menunggu pembayaran atau kedaluwarsa yang dapat dibatalkan.')
  }
  registration.registrationStatus = 'CANCELLED'
  registration.cancellationReason = reason.trim()
  registration.updatedAt = now()
  addAuditLog(store, id, 'CANCEL_REGISTRATION', `Pendaftaran dibatalkan: ${reason.trim()}`)
  save(store)
  return registration
}

export function localAdminUpdateAccountStatus(id: string, status: AccountStatus): Registration {
  if (!['INVITED', 'ACTIVE', 'SUSPENDED'].includes(status)) {
    throw new RegistrationError('VALIDATION_ERROR', 'Status akun tidak dapat diubah ke status tersebut.')
  }
  const store = load()
  const registration = findRegistration(store, id)
  registration.accountStatus = status
  if (status === 'ACTIVE') {
    registration.accountCreatedAt = registration.accountCreatedAt ?? now()
    registration.accountActivatedAt = registration.accountActivatedAt ?? now()
  }
  registration.updatedAt = now()
  addAuditLog(store, id, 'ACCOUNT_STATUS_CHANGED', `Status akun diubah menjadi ${status}`)
  save(store)
  return registration
}

export function localAdminResendPaymentInfo(id: string): Registration {
  const store = load()
  const registration = findRegistration(store, id)
  addAuditLog(store, id, 'RESEND_PAYMENT_INFO', 'Admin mengirim ulang informasi pembayaran')
  save(store)
  return registration
}

export function localAdminResendActivation(id: string): Registration {
  const store = load()
  const registration = findRegistration(store, id)
  if (registration.accountStatus === 'NOT_CREATED') registration.accountStatus = 'INVITED'
  registration.updatedAt = now()
  addAuditLog(store, id, 'RESEND_ACTIVATION', 'Admin mengirim ulang email aktivasi akun')
  save(store)
  return registration
}

export function localAdminLogRegistrationAction(id: string, action: string, note: string): AuditLogEntry {
  if (!action.trim()) throw new RegistrationError('VALIDATION_ERROR', 'Aksi wajib diisi.')
  const store = load()
  findRegistration(store, id)
  const log = addAuditLog(store, id, action.trim(), note.trim())
  save(store)
  return log
}
