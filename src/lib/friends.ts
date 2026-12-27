import { supabase } from './supabase'
import { normalizeAvatar } from './avatarImage'

export interface FriendUser {
  id: string
  username: string
  name: string
  avatar: string
  level: number
  xp: number
  streak: number
  lastSignInAt: string | null
}

export interface FriendRequest {
  id: string
  requesterId: string
  addresseeId: string
  status: 'pending' | 'accepted' | 'declined'
  createdAt: string
}

export type FriendsState =
  | { status: 'unconfigured' }
  | { status: 'error'; message: string }
  | {
      status: 'ready'
      meId: string
      users: FriendUser[]
      friendIds: string[]
      incoming: FriendRequest[]
      outgoing: FriendRequest[]
    }

type CandidateRow = {
  id: string
  username: string | null
  full_name: string | null
  avatar: string | null
  level: number
  xp: number
  streak: number
  last_sign_in_at: string | null
}

type RequestRow = {
  id: string
  requester_id: string
  addressee_id: string
  status: FriendRequest['status']
  created_at: string
}

const mapRequest = (row: RequestRow): FriendRequest => ({
  id: row.id,
  requesterId: row.requester_id,
  addresseeId: row.addressee_id,
  status: row.status,
  createdAt: row.created_at,
})

export async function fetchFriendsState(): Promise<FriendsState> {
  if (!supabase) return { status: 'unconfigured' }

  const { data: authData } = await supabase.auth.getUser()
  const me = authData.user
  if (!me) return { status: 'error', message: 'Sesi tidak ditemukan. Masuk lagi untuk melihat teman.' }

  const [candidates, requests, friends] = await Promise.all([
    supabase.rpc('list_friend_candidates'),
    supabase
      .from('friend_requests')
      .select('id, requester_id, addressee_id, status, created_at')
      .or(`requester_id.eq.${me.id},addressee_id.eq.${me.id}`),
    supabase.from('friends').select('friend_id').eq('user_id', me.id),
  ])

  if (candidates.error) return { status: 'error', message: candidates.error.message }
  if (requests.error) return { status: 'error', message: requests.error.message }
  if (friends.error) return { status: 'error', message: friends.error.message }

  const users = ((candidates.data ?? []) as CandidateRow[]).map((row) => ({
    id: row.id,
    username: row.username || row.full_name?.toLowerCase().replace(/\s+/g, '') || 'learner',
    name: row.full_name || row.username || 'Learner',
    avatar: normalizeAvatar(row.avatar),
    level: row.level ?? 1,
    xp: row.xp ?? 0,
    streak: row.streak ?? 0,
    lastSignInAt: row.last_sign_in_at,
  }))

  const allRequests = ((requests.data ?? []) as RequestRow[]).map(mapRequest)

  return {
    status: 'ready',
    meId: me.id,
    users,
    friendIds: (friends.data ?? []).map((row) => row.friend_id as string),
    incoming: allRequests.filter((request) => request.addresseeId === me.id && request.status === 'pending'),
    outgoing: allRequests.filter((request) => request.requesterId === me.id && request.status === 'pending'),
  }
}

export async function sendFriendRequest(addresseeId: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase belum dikonfigurasi.' }
  const { data: authData } = await supabase.auth.getUser()
  if (!authData.user) return { ok: false, message: 'Sesi tidak ditemukan.' }

  const { error } = await supabase.from('friend_requests').insert({
    requester_id: authData.user.id,
    addressee_id: addresseeId,
    status: 'pending',
  })
  if (error) {
    if (error.code === '23505') {
      const { error: retryError } = await supabase
        .from('friend_requests')
        .update({ status: 'pending', updated_at: new Date().toISOString() })
        .eq('requester_id', authData.user.id)
        .eq('addressee_id', addresseeId)
        .eq('status', 'declined')
      if (retryError) return { ok: false, message: 'Permintaan untuk pengguna ini sudah ada.' }
      return { ok: true, message: 'Permintaan pertemanan dikirim ulang.' }
    }
    return { ok: false, message: error.message }
  }
  return { ok: true, message: 'Permintaan pertemanan terkirim.' }
}

export async function respondFriendRequest(id: string, accept: boolean): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase belum dikonfigurasi.' }
  if (accept) {
    const { error } = await supabase.rpc('accept_friend_request', { request_id: id })
    return error ? { ok: false, message: error.message } : { ok: true, message: 'Permintaan diterima.' }
  }
  const { error } = await supabase
    .from('friend_requests')
    .update({ status: 'declined', updated_at: new Date().toISOString() })
    .eq('id', id)
  return error ? { ok: false, message: error.message } : { ok: true, message: 'Permintaan ditolak.' }
}

export async function cancelFriendRequest(id: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase belum dikonfigurasi.' }
  const { error } = await supabase.from('friend_requests').delete().eq('id', id)
  return error ? { ok: false, message: error.message } : { ok: true, message: 'Permintaan dibatalkan.' }
}

export async function removeFriendship(friendId: string): Promise<{ ok: boolean; message: string }> {
  if (!supabase) return { ok: false, message: 'Supabase belum dikonfigurasi.' }
  const { error } = await supabase.rpc('remove_friendship', { target_id: friendId })
  return error ? { ok: false, message: error.message } : { ok: true, message: 'Teman dihapus.' }
}
