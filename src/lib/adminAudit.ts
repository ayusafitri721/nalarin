import { adminSupabase } from './supabase'
import type { AuditLogEntry } from '@/types/registration'

export type AdminAuditRow = AuditLogEntry & {
  registrationNumber: string | null
  registrationName: string | null
  paymentStatus: string | null
  amount: number | null
}

export type AdminAuditFilters = {
  action?: string
  entityType?: string
  actor?: string
  from?: string | null
  to?: string | null
  limit?: number
  offset?: number
}

const BATCH_SIZE = 500
const MAX_EXPORT_ROWS = 20000

const asRecord = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' ? value as Record<string, unknown> : {}
const text = (value: unknown): string => (value == null ? '' : String(value))
const optionalText = (value: unknown): string | null => (value == null || value === '' ? null : String(value))

export async function fetchAdminAuditLogs(filters: AdminAuditFilters = {}): Promise<AdminAuditRow[]> {
  if (!adminSupabase) throw new Error('Backend admin belum dikonfigurasi.')
  const { data, error } = await adminSupabase.rpc('admin_list_audit_logs', {
    p_limit: filters.limit ?? 25,
    p_offset: filters.offset ?? 0,
    p_action: filters.action || null,
    p_entity_type: filters.entityType || null,
    p_actor: filters.actor || null,
    p_from: filters.from || null,
    p_to: filters.to || null,
  })
  if (error) throw new Error(error.message || 'Log audit gagal dimuat.')
  if (!Array.isArray(data)) return []
  return data.map((item) => {
    const row = asRecord(item)
    return {
      id: text(row.id),
      registrationId: optionalText(row.registration_id),
      actorEmail: text(row.actor_email),
      entityType: text(row.entity_type),
      entityId: optionalText(row.entity_id),
      action: text(row.action),
      note: optionalText(row.note),
      createdAt: text(row.created_at),
      registrationNumber: optionalText(row.registration_number),
      registrationName: optionalText(row.registration_name),
      paymentStatus: optionalText(row.payment_status),
      amount: row.amount == null || row.amount === '' ? null : Number(row.amount),
    }
  })
}

export async function fetchAllAdminAuditLogs(filters: AdminAuditFilters = {}): Promise<AdminAuditRow[]> {
  const all: AdminAuditRow[] = []
  for (let offset = 0; offset < MAX_EXPORT_ROWS; offset += BATCH_SIZE) {
    const batch = await fetchAdminAuditLogs({ ...filters, limit: BATCH_SIZE, offset })
    all.push(...batch)
    if (batch.length < BATCH_SIZE) return all
  }
  throw new Error(`Hasil melebihi ${MAX_EXPORT_ROWS} entri. Persempit rentang atau filter sebelum mengekspor.`)
}
