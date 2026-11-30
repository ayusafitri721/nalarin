import { supabase } from './supabase'
import type { FriendUser } from './friends'

export interface ChatMessage {
  id: string
  senderId: string
  recipientId: string
  body: string
  createdAt: string
}

export interface Conversation {
  user: FriendUser
  lastMessage: string
  lastAt: string
}

type MessageRow = {
  id: string
  sender_id: string
  recipient_id: string
  body: string
  created_at: string
}

const mapMessage = (row: MessageRow): ChatMessage => ({
  id: row.id,
  senderId: row.sender_id,
  recipientId: row.recipient_id,
  body: row.body,
  createdAt: row.created_at,
})

async function currentUserId(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getUser()
  return data.user?.id ?? null
}

export async function fetchConversations(users: FriendUser[]): Promise<Conversation[]> {
  const me = await currentUserId()
  if (!supabase || !me) return []

  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, recipient_id, body, created_at')
    .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
    .order('created_at', { ascending: false })
    .limit(300)
  if (error || !data) return []

  const byId = new Map(users.map((user) => [user.id, user]))
  const seen = new Set<string>()
  const conversations: Conversation[] = []
  for (const row of data as MessageRow[]) {
    const otherId = row.sender_id === me ? row.recipient_id : row.sender_id
    const user = byId.get(otherId)
    if (!user || seen.has(otherId)) continue
    seen.add(otherId)
    conversations.push({ user, lastMessage: row.body, lastAt: row.created_at })
  }
  return conversations
}

export async function fetchThread(otherId: string): Promise<ChatMessage[]> {
  const me = await currentUserId()
  if (!supabase || !me) return []

  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, recipient_id, body, created_at')
    .or(`and(sender_id.eq.${me},recipient_id.eq.${otherId}),and(sender_id.eq.${otherId},recipient_id.eq.${me})`)
    .order('created_at', { ascending: true })
    .limit(300)
  if (error || !data) return []
  return (data as MessageRow[]).map(mapMessage)
}

export async function sendMessage(otherId: string, body: string): Promise<{ ok: boolean; message: string }> {
  const me = await currentUserId()
  if (!supabase || !me) return { ok: false, message: 'Sesi tidak ditemukan. Masuk lagi, ya.' }
  const text = body.trim()
  if (!text) return { ok: false, message: 'Pesan tidak boleh kosong.' }
  if (text.length > 2000) return { ok: false, message: 'Pesan maksimal 2000 karakter.' }

  const { error } = await supabase.from('messages').insert({
    sender_id: me,
    recipient_id: otherId,
    body: text,
  })
  return error ? { ok: false, message: error.message } : { ok: true, message: 'Pesan terkirim.' }
}

export async function fetchUnreadCounts(): Promise<Record<string, number>> {
  const me = await currentUserId()
  if (!supabase || !me) return {}
  const { data, error } = await supabase
    .from('messages')
    .select('sender_id')
    .eq('recipient_id', me)
    .is('read_at', null)
    .limit(300)
  if (error || !data) return {}
  return (data as Array<{ sender_id: string }>).reduce<Record<string, number>>((counts, row) => {
    counts[row.sender_id] = (counts[row.sender_id] ?? 0) + 1
    return counts
  }, {})
}

export interface RecentIncoming {
  id: string
  senderId: string
  body: string
  createdAt: string
}

export async function fetchRecentIncoming(): Promise<RecentIncoming[]> {
  const me = await currentUserId()
  if (!supabase || !me) return []
  const { data, error } = await supabase
    .from('messages')
    .select('id, sender_id, body, created_at')
    .eq('recipient_id', me)
    .order('created_at', { ascending: false })
    .limit(10)
  if (error || !data) return []
  return (data as Array<{ id: string; sender_id: string; body: string; created_at: string }>).map((row) => ({
    id: row.id,
    senderId: row.sender_id,
    body: row.body,
    createdAt: row.created_at,
  }))
}

export async function markThreadRead(otherId: string): Promise<void> {
  const me = await currentUserId()
  if (!supabase || !me) return
  await supabase
    .from('messages')
    .update({ read_at: new Date().toISOString() })
    .eq('recipient_id', me)
    .eq('sender_id', otherId)
    .is('read_at', null)
}
