import { adminSupabase } from './supabase'
import { adminEmails, isAdmin as isLocalAdmin } from './adminAuth'

export type AdminAccess = {
  isAdmin: boolean
  role: string
  emails: string[]
  source: 'database' | 'local'
}

export async function fetchAdminAccess(email: string | null | undefined): Promise<AdminAccess> {
  if (!adminSupabase || !email) {
    return { isAdmin: isLocalAdmin(email), role: 'Administrator', emails: adminEmails, source: 'local' }
  }
  try {
    const { data, error } = await adminSupabase.rpc('admin_get_access')
    if (!error && data) {
      const row = Array.isArray(data) ? data[0] : data
      if (row && typeof row === 'object') {
        const record = row as Record<string, unknown>
        return {
          isAdmin: record.isAdmin === true,
          role: String(record.role ?? 'Administrator'),
          emails: Array.isArray(record.emails) ? record.emails.map(String) : adminEmails,
          source: 'database',
        }
      }
    }
  } catch {
    // Fallback ke daftar lokal bila RPC belum tersedia; semua RPC admin tetap memverifikasi ke database.
  }
  return { isAdmin: isLocalAdmin(email), role: 'Administrator', emails: adminEmails, source: 'local' }
}
