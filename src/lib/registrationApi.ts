import type { SupabaseClient } from '@supabase/supabase-js'
import { supabase, adminSupabase } from './supabase'
import type {
  AccountStatus,
  AuditLogEntry,
  PaymentStatus,
  PaymentTransaction,
  Program,
  ProgramSaveInput,
  ProgramStatus,
  Registration,
  RegistrationDetail,
  RegistrationInput,
  RegistrationStatus,
  RegistrationStatusSummary,
} from '@/types/registration'
import {
  localAdminCancelRegistration,
  localAdminGetRegistrationDetail,
  localAdminListPrograms,
  localAdminListRegistrations,
  localAdminLogRegistrationAction,
  localAdminResendActivation,
  localAdminResendPaymentInfo,
  localAdminSaveProgram,
  localAdminSetProgramStatus,
  localAdminUpdateAccountStatus,
  localGetRegistrationStatus,
  localListPublicPrograms,
  localSubmitRegistration,
} from './registrationLocal'
import { RegistrationError } from './registrationErrors'

const MISSING_BACKEND_CODES = new Set(['PGRST202', 'PGRST205', 'PGRST204', '42P01', '42883'])
let remoteSchemaAvailable: boolean | null = null

type RpcError = { code?: string | null; message?: string | null; details?: string | null; hint?: string | null }

class MissingBackendError extends Error {}

function isMissingBackend(error: RpcError): boolean {
  const code = error.code ?? ''
  const message = error.message ?? ''
  if (MISSING_BACKEND_CODES.has(code)) return true
  return /could not find the (function|table)|schema cache|does not exist/i.test(message)
}

function mapRpcError(error: RpcError): Error {
  const message = error.message ?? ''
  if (/Akses admin ditolak/i.test(message)) return new RegistrationError('FORBIDDEN', 'Akses admin ditolak.')
  return new RegistrationError('SERVER_ERROR', 'Terjadi kesalahan pada server. Silakan coba lagi beberapa saat.')
}

async function callRpc<T>(
  client: SupabaseClient | null,
  fn: string,
  params: Record<string, unknown>,
  fallback: () => T,
): Promise<T> {
  if (!client || remoteSchemaAvailable === false) {
    if (!import.meta.env.DEV) {
      throw new RegistrationError('SERVICE_UNAVAILABLE', 'Layanan pendaftaran sedang tidak tersedia. Silakan coba lagi beberapa saat.')
    }
    return fallback()
  }
  try {
    const { data, error } = await client.rpc(fn, params)
    if (error) {
      const rpcError = error as RpcError
      if (isMissingBackend(rpcError)) throw new MissingBackendError(rpcError.message ?? 'missing backend')
      throw mapRpcError(rpcError)
    }
    remoteSchemaAvailable = true
    return data as T
  } catch (error) {
    if (error instanceof MissingBackendError) {
      if (import.meta.env.DEV) {
        remoteSchemaAvailable = false
        return fallback()
      }
      throw new RegistrationError('SERVICE_UNAVAILABLE', 'Layanan pendaftaran sedang tidak tersedia. Silakan coba lagi beberapa saat.')
    }
    throw error
  }
}

const asRecord = (value: unknown): Record<string, unknown> => (value && typeof value === 'object' ? value as Record<string, unknown> : {})
const text = (value: unknown): string => (value == null ? '' : String(value))
const optionalText = (value: unknown): string | null => (value == null || value === '' ? null : String(value))
const number = (value: unknown): number => (typeof value === 'number' ? value : Number(value ?? 0))
const optionalDate = (value: unknown): string | null => (value == null || value === '' ? null : String(value))

function mapProgram(row: unknown): Program {
  const data = asRecord(row)
  const quota = number(data.quota)
  const registeredCount = number(data.registered_count ?? data.registeredCount ?? 0)
  const quotaRemaining = data.quota_remaining != null ? number(data.quota_remaining) : Math.max(quota - registeredCount, 0)
  const status = text(data.status) === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE'
  const isAvailable = typeof data.is_available === 'boolean'
    ? data.is_available
    : status === 'ACTIVE' && quota > 0 && quotaRemaining > 0
  return {
    id: text(data.id),
    slug: text(data.slug),
    name: text(data.name),
    description: text(data.description),
    price: number(data.price),
    duration: text(data.duration),
    benefits: Array.isArray(data.benefits) ? data.benefits.map(String) : [],
    quota,
    status,
    registeredCount,
    quotaRemaining,
    isAvailable,
    createdAt: optionalDate(data.created_at ?? data.createdAt) ?? undefined,
    updatedAt: optionalDate(data.updated_at ?? data.updatedAt) ?? undefined,
  }
}

function mapRegistration(row: unknown): Registration {
  const data = asRecord(row)
  return {
    id: text(data.id),
    registrationNumber: text(data.registration_number),
    fullName: text(data.full_name),
    email: text(data.email),
    phone: text(data.phone),
    gender: optionalText(data.gender),
    dateOfBirth: optionalDate(data.date_of_birth),
    schoolName: text(data.school_name),
    educationLevel: text(data.education_level),
    educationLevelOther: optionalText(data.education_level_other),
    graduationYear: number(data.graduation_year),
    city: text(data.city),
    cityCode: optionalText(data.city_code),
    schoolCity: optionalText(data.school_city),
    schoolCityCode: optionalText(data.school_city_code),
    schoolNpsn: optionalText(data.school_npsn),
    schoolMajor: optionalText(data.school_major),
    programId: text(data.program_id),
    programNameSnapshot: text(data.program_name_snapshot),
    programPriceSnapshot: number(data.program_price_snapshot),
    programDurationSnapshot: text(data.program_duration_snapshot),
    targetUniversity: text(data.target_university),
    targetStudyProgram: text(data.target_study_program),
    targetStudyProgram2: text(data.target_study_program_2),
    selectionPathway: text(data.selection_pathway),
    selectionYear: number(data.selection_year),
    referralSource: optionalText(data.referral_source),
    referralSourceOther: optionalText(data.referral_source_other),
    motivation: optionalText(data.motivation),
    additionalNotes: optionalText(data.additional_notes),
    registrationStatus: text(data.registration_status) as RegistrationStatus,
    paymentStatus: text(data.payment_status) as PaymentStatus,
    accountStatus: text(data.account_status) as AccountStatus,
    accountCreatedAt: optionalDate(data.account_created_at),
    accountActivatedAt: optionalDate(data.account_activated_at),
    cancellationReason: optionalText(data.cancellation_reason),
    submittedAt: text(data.submitted_at),
    createdAt: text(data.created_at),
    updatedAt: text(data.updated_at),
  }
}

function mapRegistrationSummary(row: unknown): RegistrationStatusSummary {
  const data = asRecord(row)
  return {
    registrationNumber: text(data.registration_number),
    fullName: text(data.full_name),
    email: text(data.email),
    programNameSnapshot: text(data.program_name_snapshot),
    programPriceSnapshot: number(data.program_price_snapshot),
    programDurationSnapshot: text(data.program_duration_snapshot),
    targetUniversity: text(data.target_university),
    targetStudyProgram: text(data.target_study_program),
    targetStudyProgram2: text(data.target_study_program_2),
    registrationStatus: text(data.registration_status) as RegistrationStatus,
    paymentStatus: text(data.payment_status) as PaymentStatus,
    accountStatus: text(data.account_status) as AccountStatus,
    submittedAt: text(data.submitted_at),
  }
}

function mapTransaction(row: unknown): PaymentTransaction {
  const data = asRecord(row)
  return {
    id: text(data.id),
    registrationId: text(data.registration_id),
    paymentProvider: optionalText(data.payment_provider),
    providerTransactionId: optionalText(data.provider_transaction_id),
    orderId: text(data.order_id),
    amount: number(data.amount),
    paymentMethod: optionalText(data.payment_method),
    paymentStatus: text(data.payment_status) as PaymentStatus,
    paidAt: optionalDate(data.paid_at),
    expiresAt: optionalDate(data.expires_at),
    failureReason: optionalText(data.failure_reason),
    createdAt: text(data.created_at),
    updatedAt: text(data.updated_at),
  }
}

function mapAuditLog(row: unknown): AuditLogEntry {
  const data = asRecord(row)
  return {
    id: text(data.id),
    registrationId: optionalText(data.registration_id),
    actorEmail: text(data.actor_email),
    entityType: text(data.entity_type),
    entityId: optionalText(data.entity_id),
    action: text(data.action),
    note: optionalText(data.note),
    createdAt: text(data.created_at),
  }
}

function toPayload(input: RegistrationInput): Record<string, unknown> {
  return {
    full_name: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    gender: input.gender || null,
    date_of_birth: input.dateOfBirth || null,
    school_name: input.schoolName.trim(),
    education_level: input.educationLevel,
    education_level_other: input.educationLevel === 'OTHER' ? input.educationLevelOther.trim() : null,
    graduation_year: input.graduationYear,
    school_npsn: input.schoolNpsn?.trim() || null,
    school_major: input.schoolMajor.trim() || null,
    program_id: input.programId,
    target_university: input.targetUniversity.trim(),
    target_study_program: input.targetStudyProgram.trim(),
    target_study_program_2: input.targetStudyProgram2.trim(),
    selection_pathway: input.selectionPathway,
    selection_year: input.selectionYear,
    referral_source: input.referralSource || null,
    referral_source_other: input.referralSource === 'OTHER' ? input.referralSourceOther.trim() : null,
    motivation: input.motivation.trim() || null,
    additional_notes: input.additionalNotes.trim() || null,
  }
}

export async function listPublicPrograms(): Promise<Program[]> {
  const rows = await callRpc<unknown[]>(supabase, 'get_public_programs', {}, () => localListPublicPrograms())
  return Array.isArray(rows) ? rows.map(mapProgram) : []
}

export async function checkEmailAvailable(email: string): Promise<boolean> {
  if (!supabase) return true
  const { data, error } = await supabase.rpc('check_registration_email_available', { p_email: email })
  if (error) return true
  return data === true
}

export async function submitRegistration(input: RegistrationInput): Promise<Registration> {
  const response = await callRpc<unknown>(supabase, 'submit_registration', { p_payload: toPayload(input) }, () => ({ ok: true, registration: localSubmitRegistration(input) }))
  const data = asRecord(response)
  if (data.ok === false) {
    throw new RegistrationError(text(data.code) || 'VALIDATION_ERROR', text(data.message) || 'Pendaftaran gagal diproses.')
  }
  const registrationData = data.registration ?? data
  return mapRegistration(registrationData)
}

export async function getRegistrationStatus(registrationNumber: string, email: string): Promise<RegistrationStatusSummary | null> {
  const response = await callRpc<unknown>(
    supabase,
    'get_registration_status',
    { p_registration_number: registrationNumber, p_email: email },
    () => {
      const summary = localGetRegistrationStatus(registrationNumber, email)
      return summary ? { found: true, registration: summary } : { found: false }
    },
  )
  const data = asRecord(response)
  if (data.found !== true) return null
  const registration = asRecord(data.registration)
  return registration.registration_number != null ? mapRegistrationSummary(registration) : data.registration as RegistrationStatusSummary
}

export interface RegistrationOnboardingInfo {
  university: string
  studyProgram: string
  studyProgram2: string
  registrationNumber: string
}

export async function getRegistrationOnboardingByEmail(email: string): Promise<RegistrationOnboardingInfo | null> {
  if (!email) return null
  try {
    const response = await callRpc<unknown>(
      supabase,
      'get_registration_onboarding',
      { p_email: email },
      () => ({ found: false }),
    )
    const data = asRecord(response)
    if (data.found !== true) return null
    const university = typeof data.target_university === 'string' ? data.target_university.trim() : ''
    if (!university) return null
    return {
      university,
      studyProgram: typeof data.target_study_program === 'string' ? data.target_study_program.trim() : '',
      studyProgram2: typeof data.target_study_program_2 === 'string' ? data.target_study_program_2.trim() : '',
      registrationNumber: typeof data.registration_number === 'string' ? data.registration_number.trim() : '',
    }
  } catch {
    return null
  }
}

export async function getRegistrationCampusByEmail(email: string): Promise<string | null> {
  return (await getRegistrationOnboardingByEmail(email))?.university ?? null
}

const REGISTRATION_CAMPUS_KEY = 'evenlyns:registration-campuses'

/** Simpan kampus yang dipilih saat pendaftaran, kunci by email (fallback lokal). */
export function saveRegistrationCampus(email: string, campusCode: string): void {
  try {
    const raw = localStorage.getItem(REGISTRATION_CAMPUS_KEY)
    const map: Record<string, string> = raw ? JSON.parse(raw) : {}
    map[email.trim().toLowerCase()] = campusCode
    localStorage.setItem(REGISTRATION_CAMPUS_KEY, JSON.stringify(map))
  } catch { /* storage opsional */ }
}

/** Baca kampus dari pendaftaran berdasarkan email (fallback lokal). */
export function getRegistrationCampusFromStorage(email: string): string | null {
  try {
    const raw = localStorage.getItem(REGISTRATION_CAMPUS_KEY)
    if (!raw) return null
    const map: Record<string, string> = JSON.parse(raw)
    return map[email.trim().toLowerCase()] ?? null
  } catch {
    return null
  }
}

export async function fetchAdminRegistrations(): Promise<Registration[]> {
  const rows = await callRpc<unknown[]>(adminSupabase, 'admin_list_registrations', {}, () => localAdminListRegistrations())
  return Array.isArray(rows) ? rows.map(mapRegistration) : []
}

export async function fetchAdminRegistrationDetail(id: string): Promise<RegistrationDetail | null> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_get_registration',
    { p_registration_id: id },
    () => {
      const detail = localAdminGetRegistrationDetail(id)
      if (!detail) return { found: false }
      return {
        found: true,
        registration: detail.registration,
        transactions: detail.transactions,
        events: detail.events,
      }
    },
  )
  const data = asRecord(response)
  if (data.found !== true) return null
  const rawTransactions = Array.isArray(data.transactions) ? data.transactions : []
  const rawEvents = Array.isArray(data.events) ? data.events : []
  const rawRegistration = asRecord(data.registration)
  const registration = rawRegistration.registration_number != null ? mapRegistration(rawRegistration) : data.registration as Registration
  return {
    registration,
    transactions: rawTransactions.map((row) => (asRecord(row).registration_id != null ? mapTransaction(row) : row as PaymentTransaction)),
    events: rawEvents.map((row) => (asRecord(row).actor_email != null ? mapAuditLog(row) : row as AuditLogEntry)),
  }
}

export async function fetchAdminPrograms(): Promise<Program[]> {
  const rows = await callRpc<unknown[]>(adminSupabase, 'admin_list_programs', {}, () => localAdminListPrograms())
  return Array.isArray(rows) ? rows.map(mapProgram) : []
}

export async function saveAdminProgram(input: ProgramSaveInput): Promise<Program> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_save_program',
    {
      p_payload: {
        id: input.id ?? null,
        slug: input.slug ?? null,
        name: input.name,
        description: input.description,
        price: input.price,
        duration: input.duration,
        benefits: input.benefits,
        quota: input.quota,
        status: input.status,
      },
    },
    () => ({ ok: true, program: localAdminSaveProgram(input) }),
  )
  const data = asRecord(response)
  if (data.ok === false) throw new RegistrationError(text(data.code) || 'VALIDATION_ERROR', text(data.message) || 'Program gagal disimpan.')
  return mapProgram(data.program)
}

export async function setAdminProgramStatus(id: string, status: ProgramStatus): Promise<Program> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_set_program_status',
    { p_program_id: id, p_status: status },
    () => ({ ok: true, program: localAdminSetProgramStatus(id, status) }),
  )
  const data = asRecord(response)
  if (data.ok === false) throw new RegistrationError(text(data.code) || 'VALIDATION_ERROR', text(data.message) || 'Status program gagal diubah.')
  return mapProgram(data.program)
}

function mapRegistrationResponse(response: unknown, fallbackMessage: string): Registration {
  const data = asRecord(response)
  if (data.ok === false) throw new RegistrationError(text(data.code) || 'VALIDATION_ERROR', text(data.message) || fallbackMessage)
  return mapRegistration(data.registration)
}

export async function cancelRegistration(id: string, reason: string): Promise<Registration> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_cancel_registration',
    { p_registration_id: id, p_reason: reason },
    () => ({ ok: true, registration: localAdminCancelRegistration(id, reason) }),
  )
  return mapRegistrationResponse(response, 'Pendaftaran gagal dibatalkan.')
}

export async function updateAccountStatus(id: string, status: AccountStatus): Promise<Registration> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_update_account_status',
    { p_registration_id: id, p_status: status },
    () => ({ ok: true, registration: localAdminUpdateAccountStatus(id, status) }),
  )
  return mapRegistrationResponse(response, 'Status akun gagal diubah.')
}

export async function resendPaymentInfo(id: string): Promise<Registration> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_resend_payment_info',
    { p_registration_id: id },
    () => ({ ok: true, registration: localAdminResendPaymentInfo(id) }),
  )
  return mapRegistrationResponse(response, 'Informasi pembayaran gagal dikirim ulang.')
}

export async function resendActivation(id: string): Promise<Registration> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_resend_activation',
    { p_registration_id: id },
    () => ({ ok: true, registration: localAdminResendActivation(id) }),
  )
  return mapRegistrationResponse(response, 'Email aktivasi gagal dikirim ulang.')
}

export async function logRegistrationAction(id: string, action: string, note: string): Promise<void> {
  const response = await callRpc<unknown>(
    adminSupabase,
    'admin_log_registration_action',
    { p_registration_id: id, p_action: action, p_note: note },
    () => ({ ok: true, log: localAdminLogRegistrationAction(id, action, note) }),
  )
  const data = asRecord(response)
  if (data.ok === false) throw new RegistrationError(text(data.code) || 'VALIDATION_ERROR', text(data.message) || 'Aksi admin gagal dicatat.')
}
