import { adminSupabase } from './supabase'
import { normalizeAvatar } from './avatarImage'

export interface AdminUser {
  id: string
  name: string
  username: string
  email: string
  avatar: string
  level: number
  xp: number
  streak: number
  onboardingDone: boolean
  lessonsCompleted: number
  createdAt: string
  lastSignInAt: string | null
}

export type AdminUsersResult =
  | { status: 'ready'; users: AdminUser[] }
  | { status: 'unconfigured' }
  | { status: 'error'; message: string }

type AdminUserRow = {
  id: string
  username: string | null
  full_name: string | null
  email: string | null
  avatar: string | null
  level: number
  xp: number
  streak: number
  onboarding_done: boolean
  lessons_completed: number
  created_at: string
  last_sign_in_at: string | null
}

export async function fetchAdminUsers(): Promise<AdminUsersResult> {
  if (!adminSupabase) return { status: 'unconfigured' }

  const { data, error } = await adminSupabase.rpc('admin_list_users')
  if (error) return { status: 'error', message: error.message }

  const users = ((data ?? []) as AdminUserRow[]).map((row) => ({
    id: row.id,
    name: row.full_name || row.username || 'Learner',
    username: row.username ?? '',
    email: row.email ?? '',
    avatar: normalizeAvatar(row.avatar),
    level: row.level ?? 1,
    xp: row.xp ?? 0,
    streak: row.streak ?? 0,
    onboardingDone: Boolean(row.onboarding_done),
    lessonsCompleted: row.lessons_completed ?? 0,
    createdAt: row.created_at,
    lastSignInAt: row.last_sign_in_at,
  }))

  return { status: 'ready', users }
}
